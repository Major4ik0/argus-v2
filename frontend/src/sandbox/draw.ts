import { influenceRadius } from './cellView.ts'
import type { MapView } from './cellView.ts'
import { biomeAt, surfaces } from './registries.ts'
import type { Graphics } from './graphics.ts'
import { personName } from './industry.ts'
import { isAdult } from './society.ts'
import { shade, stateColors } from './world.ts'
import type { World } from './world.ts'

const shirts = ['#fae3aa', '#d78161', '#f3bb64', '#b4d7bd']

export function renderer(canvas: HTMLCanvasElement) {
  const view = canvas.getContext('2d')!
  const layer = document.createElement('canvas')
  let size = 0, cells = 0
  const map = layer.getContext('2d')!
  let pixels: ImageData
  const dirty = new Set<number>()
  const chunkSize = 16
  let rowChunks = 0
  let mode: MapView = 'normal'
  let territory: Uint8Array | undefined
  let influenceKey = ''
  let depositKey = ''
  let resourceTiles = new Set<number>()
  const full = () => { for (let i = 0; i < rowChunks ** 2; i++) dirty.add(i) }

  function overlays(world: World) {
    if (mode === 'resources') {
      const tiles = world.deposits.filter(d => d.revealed && d.remaining).map(d => d.at)
      const key = tiles.join(',')
      if (key !== depositKey) {
        const previous = resourceTiles
        resourceTiles = new Set(tiles)
        for (const at of previous) if (!resourceTiles.has(at)) mark(at)
        for (const at of resourceTiles) if (!previous.has(at)) mark(at)
        depositKey = key
      }
    }
    if (mode !== 'territory') return
    const key = world.villages.map(v => `${v.center}:${v.state}`).join(',')
    if (key === influenceKey && territory) return
    influenceKey = key
    territory = new Uint8Array(cells)
    const distances = new Uint16Array(cells)
    distances.fill(influenceRadius ** 2 + 1)
    for (const town of world.villages) {
      const cx = town.center % size, cy = town.center / size | 0
      for (let dy = -influenceRadius; dy <= influenceRadius; dy++) for (let dx = -influenceRadius; dx <= influenceRadius; dx++) {
        const x = cx + dx, y = cy + dy
        if (x < 0 || y < 0 || x >= size || y >= size) continue
        const squared = dx * dx + dy * dy, at = y * size + x
        if (squared >= distances[at]) continue
        distances[at] = squared
        territory[at] = 1 + town.state % stateColors.length
      }
    }
    full()
  }

  function pixel(world: World, at: number) {
    const x = at % size, y = at / size | 0
    const tile = world.terrain[at]
    const north = y > 0 ? world.terrain[at - size] : tile
    const west = x > 0 ? world.terrain[at - 1] : tile
    const spot = shade(x, y, world.seed)
    let tone = (spot - .5) * (tile < 2 ? 11 : 27)
    if (tile === 0 && spot > .986) tone += 16
    if (tile === 1 && (north >= 2 || west >= 2)) tone += 28
    if (tile === 3 && spot > .94) tone += 23
    if (tile === 4) tone += north === 4 ? -9 : 18
    if (tile === 5 && north !== 5) tone += 30
    const surface = surfaces[tile as keyof typeof surfaces]
    let rgb = surface.color
    const layers = world.layers, biome = biomeAt(layers.biome[at])
    if (mode === 'biome') rgb = biome.color
    else if (mode === 'height') rgb = [layers.height[at], layers.height[at], layers.height[at]]
    else if (mode === 'temperature') rgb = [layers.temperature[at], 75, 255 - layers.temperature[at]]
    else if (mode === 'moisture') rgb = [235 - layers.moisture[at] * .75, 105, layers.moisture[at]]
    else if (mode === 'fertility') rgb = [120 - layers.fertility[at] * .32, layers.fertility[at], 54]
    else if (mode === 'resources') rgb = resourceTiles.has(at) ? [255, 215, 100] : rgb.map(n => n * .53) as [number, number, number]
    else if (mode === 'territory' && territory?.[at] && surface.walkable) {
      const color = parseInt(stateColors[territory[at] - 1].slice(1), 16)
      rgb = [color >> 16, color >> 8 & 255, color & 255]
    } else if (mode === 'normal' && world.generation) {
      if (surface.growth > 0) {
        const shade = layers.vegetation[at] >= 160 ? .74 : 1
        rgb = [(rgb[0] * .55 + biome.color[0] * .45) * shade, (rgb[1] * .55 + biome.color[1] * .45) * shade,
          (rgb[2] * .55 + biome.color[2] * .45) * shade]
      } else if (layers.water[at] >= 2 && tile === 1) rgb = [49, 118, 142]
    }
    const offset = at * 4
    pixels.data[offset] = rgb[0] + tone
    pixels.data[offset + 1] = rgb[1] + tone
    pixels.data[offset + 2] = rgb[2] + tone
    pixels.data[offset + 3] = 255
  }

  function reset(world: World) {
    size = world.size
    cells = size * size
    rowChunks = size / chunkSize
    layer.width = layer.height = size
    pixels = map.createImageData(size, size)
    dirty.clear()
    influenceKey = ''; territory = undefined; depositKey = ''; resourceTiles.clear()
    full()
  }

  function mark(at: number) {
    for (const cell of [at, at + 1, at + size]) {
      if (cell >= cells) continue
      dirty.add(Math.floor((cell / size | 0) / chunkSize) * rowChunks +
        Math.floor((cell % size) / chunkSize))
    }
  }

  function draw(world: World, x: number, y: number, scale: number, selected: number | undefined, hover: { x: number; y: number; radius: number } | undefined, graphics: Graphics) {
    overlays(world)
    let budget = 1024
    for (const chunk of dirty) {
      if (!budget--) break
      const left = chunk % rowChunks * chunkSize
      const top = (chunk / rowChunks | 0) * chunkSize
      for (let cy = top; cy < top + chunkSize; cy++) {
        for (let cx = left; cx < left + chunkSize; cx++) pixel(world, cy * size + cx)
      }
      map.putImageData(pixels, 0, 0, left, top, chunkSize, chunkSize)
      dirty.delete(chunk)
    }

    const dpr = Math.min(window.devicePixelRatio || 1, graphics.dpr)
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr)
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    view.setTransform(dpr, 0, 0, dpr, 0, 0)
    view.fillStyle = '#0f3a4c'
    view.fillRect(0, 0, w / dpr, h / dpr)
    view.imageSmoothingEnabled = false
    view.drawImage(layer, x, y, size * scale, size * scale)

    for (const at of graphics.effects ? world.fire : []) {
      const left = x + (at % size) * scale
      const top = y + (at / size | 0) * scale
      view.fillStyle = graphics.effects > 1 && world.tick % 2 ? '#f3a24e' : '#f67449'
      view.fillRect(left, top, Math.max(scale, 2), Math.max(scale, 2))
    }

    const counts = new Map<number, number>()
    for (const person of world.people) counts.set(person.village, (counts.get(person.village) ?? 0) + 1)
    for (const village of world.villages) {
      const count = counts.get(village.id) ?? 0
      view.strokeStyle = stateColors[village.state % stateColors.length] + 'aa'
      view.lineWidth = 1
      view.beginPath()
      view.arc(x + (village.center % size + .5) * scale,
        y + ((village.center / size | 0) + .5) * scale,
        Math.min(24, 10 + count) * scale, 0, Math.PI * 2)
      view.stroke()
    }
    if (scale < 2.5) {
      for (const village of world.villages) {
        const left = Math.round(x + (village.center % size + .5) * scale)
        const top = Math.round(y + ((village.center / size | 0) + .5) * scale) - 7
        view.fillStyle = '#263532'
        view.fillRect(left - 2, top - 7, 11, 9)
        view.fillStyle = stateColors[village.state % stateColors.length]
        view.fillRect(left, top - 5, 7, 4)
        view.fillRect(left, top - 1, 1, 5)
      }
    }

    for (const deposit of world.deposits) {
      if (!deposit.revealed || !deposit.remaining || scale < 2.5) continue
      const left = x + (deposit.at % size + .5) * scale
      const top = y + ((deposit.at / size | 0) + .5) * scale
      if (left < -8 || top < -8 || left > w / dpr + 8 || top > h / dpr + 8) continue
      const pixel = Math.max(1, scale * .25)
      view.fillStyle = '#30342c'
      view.fillRect(left - 2 * pixel, top - pixel, 4 * pixel, 3 * pixel)
      view.fillStyle = deposit.kind === 'gem' ? '#e6b1f0' : deposit.kind === 'ore' ? '#f0a670' : '#c3c0ae'
      view.fillRect(left - pixel, top - pixel, 2 * pixel, 2 * pixel)
    }

    for (const house of world.houses) {
      const left = x + (house.at % size + .5) * scale
      const top = y + ((house.at / size | 0) + .5) * scale
      const unit = Math.max(.85, scale * .48)
      if (left < -7 * unit || top < -7 * unit || left > w / dpr + 7 * unit || top > h / dpr + 7 * unit) continue
      const tile = (color: string, dx: number, dy: number, width: number, height: number) => {
        view.fillStyle = color
        view.fillRect(left + dx * unit, top + dy * unit, width * unit, height * unit)
      }
      if (graphics.detail === 0) {
        tile(house.work ? '#f8cc79' : '#c98e58', -2, -2, 4, 4)
      } else if (!house.level) {
        tile('#8a6947', -3, -2, 6, 5)
        tile('#d1a96c', -3, -2, 1, 5)
        tile('#d1a96c', 2, -2, 1, 5)
        tile('#e4c384', -2, 1, 4, 1)
      } else if (house.kind === 'house') {
        const extent = house.level + 1
        tile('#293c2c', -extent, 1, extent * 2 + 1, 2)
        tile(['#d9b375', '#c98e58', '#8e9da0'][house.level - 1], -extent, -1, 2 * extent, 4)
        tile(['#8e6241', '#9c4938', '#536c83'][house.level - 1], -extent - 1, -2, extent * 2 + 2, 2)
        tile(['#cb935a', '#d48551', '#7896ac'][house.level - 1], -extent, -3, 2 * extent, 1)
        tile('#584737', 0, 1, 1, 2)
        if (house.level > 1) tile('#f1d392', -2, 0, 1, 1)
        if (house.level > 2) tile('#c3b4a1', 2, -4, 1, 2)
      } else if (house.kind === 'farm') {
        tile('#7b5736', -4, -2, 8, 5)
        for (let row = -3; row < 4; row += 2) tile('#a5ae54', row, -1, 1, 3)
      } else if (house.kind === 'mine') {
        tile('#737d77', -4, -1, 8, 4)
        tile('#555e5a', -3, -3, 6, 2)
        tile('#2a3130', -2, -1, 4, 4)
        tile('#b18f60', -2, -1, 1, 4)
        tile('#b18f60', 1, -1, 1, 4)
      } else {
        const accent = { workshop: '#6f957e', forge: '#aa6159', store: '#9f8b58', port: '#648b98' }[house.kind]
        tile('#9a7652', -3, 0, 6, 3)
        tile(accent, -4, -2, 8, 2)
        tile(accent, -3, -3, 6, 1)
        if (house.kind === 'forge') {
          tile('#555c62', 2, -5, 1, 4)
          tile('#e59c52', -1, 1, 2, 1)
        }
      }
      if (house.work) {
        tile(house.priority ? '#f8cc79' : '#d6e5bb', -2, -6, 4, 1)
        tile('#725741', -3, -4, 1, 5)
      }
    }

    for (const animal of world.animals) {
      const left = x + (animal.at % size + .5) * scale
      const top = y + ((animal.at / size | 0) + .5) * scale
      if (left < -8 || top < -8 || left > w / dpr + 8 || top > h / dpr + 8) continue
      const unit = Math.max(.85, scale * .24)
      view.fillStyle = animal.kind === 'fox' ? '#dc864b' : '#cbb17c'
      view.fillRect(left - 2 * unit, top, unit * 4, unit * 2)
      view.fillRect(left + unit, top - unit, unit * 2, unit * 2)
      if (scale >= 3 && graphics.detail >= 2) {
        view.fillStyle = animal.kind === 'fox' ? '#f5d6a5' : '#635645'
        view.fillRect(left - 3 * unit, top - unit, 2 * unit, unit)
        view.fillRect(left + 2 * unit, top - 2 * unit, unit, unit)
      }
    }

    for (const campaign of world.campaigns) {
      const left = x + (campaign.at % size + .5) * scale
      const top = y + ((campaign.at / size | 0) + .5) * scale
      const unit = Math.max(1.4, scale * .45)
      view.fillStyle = '#572e34'
      view.fillRect(left - 2 * unit, top - unit, 4 * unit, 3 * unit)
      view.fillStyle = '#ec9e7c'
      view.fillRect(left - unit, top - 4 * unit, 4 * unit, 2 * unit)
      view.fillRect(left - unit, top - 4 * unit, unit, 6 * unit)
    }
    for (const ship of world.ships) {
      const left = x + (ship.at % size + .5) * scale
      const top = y + ((ship.at / size | 0) + .5) * scale
      const unit = Math.max(1.15, scale * .46)
      view.fillStyle = '#9bced1'
      view.fillRect(left - 4 * unit, top + unit, 8 * unit, unit)
      view.fillStyle = '#986448'
      view.fillRect(left - 3 * unit, top, 6 * unit, 1.4 * unit)
      view.fillStyle = ship.kind === 'trade' ? '#e5bd75' : ship.kind === 'colony' ? '#8dd8b2' : '#f2e7c8'
      view.fillRect(left, top - 4 * unit, 2 * unit, 4 * unit)
    }
    const embarked = new Set(world.ships.flatMap(s => s.passengers))
    for (const person of world.people) {
      if (embarked.has(person.id) || (scale < graphics.distance && selected !== person.id)) continue
      const left = x + (person.at % size + .5) * scale
      const top = y + ((person.at / size | 0) + .5) * scale
      if (left < -8 || top < -8 || left > w / dpr + 8 || top > h / dpr + 8) continue
      const unit = Math.max(1, scale * (isAdult(world, person) ? .31 : .21))
      if (graphics.detail >= 2) {
        view.fillStyle = '#263532'
        view.fillRect(left - unit, top, 2 * unit, 2 * unit)
      }
      view.fillStyle = world.fever[person.id] > 0 ? '#bd98ce' : shirts[person.id % shirts.length]
      view.fillRect(left - unit, top, 2 * unit, unit)
      if (graphics.detail >= 1) {
        view.fillStyle = '#fee4af'
        view.fillRect(left - unit / 2, top - unit, unit, unit)
      }
      if (graphics.names && scale >= 6) {
        view.fillStyle = '#fff2bb'
        view.font = '10px sans-serif'
        view.fillText(personName(person), left + unit + 2, top - unit)
      }
      if (selected === person.id) {
        view.strokeStyle = '#ffdb91'
        view.lineWidth = 1
        view.strokeRect(left - unit - 2, top - unit - 2, 2 * unit + 4, 3 * unit + 4)
      }
    }

    if (hover) {
      view.beginPath()
      view.arc(x + (hover.x + .5) * scale, y + (hover.y + .5) * scale,
        Math.max(3, (hover.radius + .5) * scale), 0, 2 * Math.PI)
      view.strokeStyle = '#fff2bb'
      view.lineWidth = 1
      view.stroke()
    }
  }

  return { reset, mark, draw, get pending() { return dirty.size > 0 }, view(next: MapView) { mode = next; full() } }
}
