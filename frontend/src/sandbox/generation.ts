import { biomeAt, deposits, surfaceAt } from './registries.ts'
import type { Resource } from './registries.ts'
import { byte, createLandscape, water } from './landscape.ts'
import type { GenerationSettings, Landscape } from './landscape.ts'
import type { Deposit, MapKind } from './model.ts'
import { neighbors } from './navigation.ts'
import { shade } from './worldPrimitives.ts'

type TileMap = { size: number; terrain: Uint8Array; layers: Landscape }
type Island = { x: number; y: number; rx: number; ry: number }
const directional = (from: number, to: number) => to === from - 1 ? 1 : to === from + 1 ? 2 : to < from ? 3 : 4
export const flowTarget = (at: number, direction: number, size: number) =>
  [at, at - 1, at + 1, at - size, at + size][direction]

function noise(x: number, y: number, span: number, seed: number) {
  const i = Math.floor(x / span), j = Math.floor(y / span)
  const dx = x / span - i, dy = y / span - j
  const u = dx * dx * (3 - 2 * dx), v = dy * dy * (3 - 2 * dy)
  const a = shade(i, j, seed) * (1 - u) + shade(i + 1, j, seed) * u
  const b = shade(i, j + 1, seed) * (1 - u) + shade(i + 1, j + 1, seed) * u
  return a * (1 - v) + b * v
}

function geography(kind: MapKind, islands: number, seed: number): Island[] {
  if (kind === 'blank') return []
  if (kind === 'mainland') return [{ x: .48, y: .52, rx: .47, ry: .40 }]
  if (kind === 'island' || kind === 'mountains' || kind === 'desert' || kind === 'ice') {
    return [{ x: .5, y: .5, rx: .39, ry: .42 }]
  }
  if (kind === 'continents') return [{ x: .26, y: .47, rx: .23, ry: .41 }, { x: .76, y: .53, rx: .19, ry: .36 }]
  const count = kind === 'ocean' ? 1 + Math.round(islands / 25) : kind === 'islets' ?
    8 + Math.round(islands / 4) : 3 + Math.round(islands / 10)
  const across = Math.ceil(Math.sqrt(count))
  return Array.from({ length: count }, (_, i) => {
    const spread = kind === 'ocean' ? .34 : kind === 'islets' ? .48 : .70
    const radius = spread / across * (.73 + shade(i, 8, seed) * .36)
    return {
      x: (i % across + .30 + shade(i, 4, seed) * .38) / across,
      y: (Math.floor(i / across) + .30 + shade(i, 6, seed) * .38) / across,
      rx: radius, ry: radius * (.67 + shade(i, 10, seed) * .4),
    }
  })
}

function biomeFor(height: number, heat: number, wet: number, unusual: number, kind: MapKind) {
  if (height >= 186) return unusual > .72 && kind === 'mountains' ? 10 : unusual < .22 ? 12 : 9
  if (heat < 64) return wet >= 120 ? 8 : 7
  if (heat > 137 && wet < 88) return 5
  if (wet > 196 && height < 157) return unusual > .73 ? 11 : 6
  if (unusual < .13 && height > 153) return 14
  if (unusual > .83 && wet > 120 && heat > 80) return 13
  if (heat > 168) return wet >= 168 ? 3 : 4
  if (heat < 106 && wet >= 97) return 2
  return wet >= 135 ? 1 : 0
}

export function* generateLandscape(seed: number, kind: MapKind, options: GenerationSettings):
  Generator<number, TileMap & { deposits: Deposit[] }> {
  const { size } = options
  const terrain = new Uint8Array(size * size)
  const layers = createLandscape(terrain.length)
  const tileMap = { size, terrain, layers }
  const islands = geography(kind, options.islands, seed)
  const baseSea = (options.sea - options.land) * .29 + (kind === 'ocean' ? 15 : 0)
  const relief = .65 + options.mountains * .009 + (kind === 'mountains' ? .65 : 0)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = x / size, py = y / size
      const at = y * size + x
      let shape = -1
      for (const island of islands) {
        const dx = (px - island.x) / island.rx, dy = (py - island.y) / island.ry
        shape = Math.max(shape, 1 - dx * dx - dy * dy)
      }
      const ridge = noise(px, py, .112, seed) - .5
      const detail = noise(px, py, .025, seed + 52) - .5
      const elevation = kind === 'blank' ? 88 : byte(112 + 40 * shape + 44 * ridge * relief + 11 * detail -
        baseSea + Math.max(0, shape) * 55 * relief)
      const temp = byte((kind === 'ice' ? 57 : kind === 'desert' ? 203 : 158) + (options.temperature - 50) * 1.7 -
        Math.abs(py * 2 - 1) * 75 - Math.max(0, elevation - 135) * .72 + 33 * detail)
      const moisture = byte((kind === 'desert' ? 54 : 135) + (options.humidity - 50) * 1.7 +
        (noise(px, py, .13, seed + 93) - .5) * 144 - Math.max(0, elevation - 160) * .35)
      layers.height[at] = elevation
      layers.temperature[at] = temp
      layers.moisture[at] = moisture
      if (elevation < 124) {
        terrain[at] = elevation < 83 ? 0 : elevation < 113 ? 6 : 1
        if (temp < 29 && elevation >= 106) terrain[at] = 11
        layers.biome[at] = 15
        layers.water[at] = water.salt
        continue
      }
      const rare = noise(px, py, .073, seed + 185)
      const biome = biomeFor(elevation, temp, moisture, rare, kind)
      const rule = biomeAt(biome)
      layers.biome[at] = biome
      terrain[at] = biome === 10 && elevation > 205 && rare > .82 ? 12 :
        temp < 52 && elevation > 135 ? 10 : elevation > 195 ? 9 : elevation > 170 ? 8 :
          elevation < 131 || biome === 5 ? 2 : biome === 6 || (biome === 14 && rare < .06) ? 7 : 3
      layers.fertility[at] = byte(rule.fertility + 27 * detail)
      layers.vegetation[at] = byte(surfaceAt(terrain[at]).growth * options.plants / 37 *
        (rule.fertility / 155) * (.5 + noise(px, py, .065, seed + 11)))
    }
    if ((y & 15) === 15) yield Math.floor(72 * (y + 1) / size)
  }
  if (kind !== 'blank') hydrology(tileMap, options, seed)
  yield 89
  const found = kind === 'blank' ? [] : naturalDeposits(tileMap, options.resources, seed)
  yield 98
  return { ...tileMap, deposits: found }
}

function hydrology(map: TileMap, options: GenerationSettings, seed: number) {
  const { size, terrain, layers } = map
  const { height } = layers
  const center = (i: number, salt: number) => {
    const x = 6 + Math.floor(shade(i, salt, seed) * (size - 12))
    const y = 6 + Math.floor(shade(i, salt + 1, seed) * (size - 12))
    return y * size + x
  }
  const lakes = Math.round(options.lakes / 6 * size / 512)
  const rivers = Math.round(options.rivers / 4 * size / 512)
  const wet = (at: number, kind: number) => {
    layers.water[at] = kind
    layers.biome[at] = 15
    layers.moisture[at] = 255
    layers.fertility[at] = 0
    layers.vegetation[at] = 0
    terrain[at] = 1
  }
  for (let i = 0, made = 0; made < lakes && i < lakes * 80; i++) {
    const at = center(i, 43)
    if (layers.water[at] || height[at] < 139 || height[at] > 170 || layers.moisture[at] < 115) continue
    const rim = height[at] + 8
    const radius = 2 + Math.floor(shade(i, 50, seed) * 4)
    for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy > radius * radius) continue
      const cell = at + dy * size + dx
      if (!layers.water[cell] && height[cell] < rim) { height[cell] = Math.min(height[cell], 132); wet(cell, water.lake) }
    }
    made++
  }
  for (let i = 0, made = 0; made < rivers && i < rivers * 100; i++) {
    const source = center(i, 63)
    if (layers.water[source] || height[source] < 152 || layers.moisture[source] < 65) continue
    const path = [source]
    let at = source
    for (let step = 0; step < size && !layers.water[at]; step++) {
      let next = at
      for (const candidate of neighbors(at, size)) if (height[candidate] < height[next]) next = candidate
      if (next === at) break
      path.push(next)
      at = next
    }
    if (path.length < 6) continue
    for (let j = 0; j < path.length - 1; j++) {
      wet(path[j], j === 0 ? water.source : water.river)
      layers.flow[path[j]] = directional(path[j], path[j + 1])
    }
    if (layers.water[at] === water.salt && terrain[at] !== 11) layers.water[at] = water.mouth
    else if (!layers.water[at]) wet(at, water.lake)
    made++
  }
}

function naturalDeposits({ size, terrain, layers }: TileMap, density: number, seed: number) {
  const result: Deposit[] = []
  if (!density) return result
  const step = Math.max(11, Math.round(23 - density / 9))
  for (let y = 0; y < size; y += step) for (let x = 0; x < size; x += step) {
    if (shade(x, y, seed + 44) > density / 100) continue
    const px = Math.min(size - 1, x + Math.floor(shade(x, y, seed + 45) * step))
    const py = Math.min(size - 1, y + Math.floor(shade(x, y, seed + 46) * step))
    const at = py * size + px
    const rock = noise(px, py, 37, seed + 47)
    const surface = surfaceAt(terrain[at])
    const biome = biomeAt(layers.biome[at])
    const pool = [...new Set([...surface.deposits, ...biome.resources])] as Resource[]
    const available = pool.filter(resource => {
      if (resource === 'fish') return layers.water[at] !== water.dry && surface.navigable
      if (resource === 'fresh') return layers.water[at] >= water.lake && layers.water[at] !== water.mouth
      if (resource === 'wood') return layers.vegetation[at] >= 160
      if (resource === 'food') return surface.growth > 0 && layers.fertility[at] >= 80
      return !surface.navigable && (resource === 'clay' || resource === 'sand' || layers.height[at] > 138)
    })
    let weight = 0
    const rates = available.map(resource => {
      const preferred = ['stone', 'ore', 'copper', 'coal', 'silver', 'gold', 'gem', 'crystal'].includes(resource)
      const rate = deposits[resource].rarity * (preferred ? .28 + rock * 1.5 : 1)
      weight += rate
      return rate
    })
    let roll = shade(x, y, seed + 49) * weight
    const resource = available.find((_, index) => (roll -= rates[index]) < 0)
    if (resource) result.push({ at, kind: resource, remaining: deposits[resource].stock, revealed: surface.navigable || resource === 'wood' || resource === 'food' })
  }
  return result
}
