import { identify } from './entities.ts'
import { spatialGrid } from './spatial.ts'
import { record } from './events.ts'
import { invalidateWater } from './sailing.ts'
import { isAdult } from './society.ts'
import { cells, land, neighbors,  shade, size, villageName, weather } from './worldPrimitives.ts'
import type { Animal, Power, Species, World } from './model.ts'

import { diseases, laws } from './registries.ts'
import { reconcile } from './reconcile.ts'
import { animalLimit } from './model.ts'
export { fauna, powers } from './registries.ts'
export type { Power, Species } from './model.ts'
export const ecologyDefaults = () => ({
  animals: [] as Animal[],
  fever: {} as Record<number, number>,
  laws: { regrowth: laws.regrowth.default, weather: laws.weather.default },
})

export function season(tick: number) {
  return ['Весна', 'Лето', 'Осень', 'Зима'][Math.floor(tick / 180) % 4]
}

function within(a: number, b: number, radius: number) {
  const dx = a % size - b % size, dy = Math.floor(a / size) - Math.floor(b / size)
  return dx * dx + dy * dy <= radius * radius
}

export function populateFauna(world: World) {
  for (let block = 0; block < 64; block++) {
    for (let attempt = 0; attempt < 12; attempt++) {
      const x = block % 8 * 64 + Math.floor(shade(block, attempt, world.seed) * 64)
      const y = Math.floor(block / 8) * 64 + Math.floor(shade(attempt, block, world.seed + 11) * 64)
      const at = y * size + x
      if (world.terrain[at] !== 3 && world.terrain[at] !== 4) continue
      addAnimal(world, at, block % 6 === 0 ? 'fox' : 'grazer')
      break
    }
  }
}

export function addAnimal(world: World, at: number, kind: Species) {
  if (!land(world, at) || world.animals.length >= animalLimit || world.animals.some(animal => animal.at === at)) return false
  world.animals.push(identify(world, { at, kind, energy: 16 }))
  return true
}

export function cast(world: World, power: Power, at: number, radius: number, changed: (at: number) => void) {
  const affected = Math.max(2, radius)
  if (power === 'fever' || power === 'heal') {
    const people = world.people.filter(p => within(p.at, at, affected))
    let count = 0
    for (const p of people) {
      if (power === 'heal') { p.health = 100; delete world.fever[p.id]; count++ }
      else if (!world.fever[p.id]) { world.fever[p.id] = diseases.fever.duration; count++ }
    }
    if (count) record(world, power === 'heal' ? `Исцелено жителей: ${count}.` : `Лихорадка охватила жителей: ${count}.`, 'disease', 'ecology', [], at, { action: power, count })
    return count > 0
  }
  let count = 0
  const destroyed = new Set<number>()
  const buildings = new Set(world.houses.map(b => b.at))
  const cx = at % size, cy = Math.floor(at / size)
  for (let y = Math.max(0, cy - affected); y <= Math.min(size - 1, cy + affected); y++) {
    for (let x = Math.max(0, cx - affected); x <= Math.min(size - 1, cx + affected); x++) {
      const tile = y * size + x
      if (!within(tile, at, affected) || !land(world, tile)) continue
      if (power === 'grove' && world.terrain[tile] === 3 && !buildings.has(tile)) {
        world.terrain[tile] = 4
        changed(tile)
        count++
      } else if (power === 'quake') {
        if (buildings.has(tile)) destroyed.add(tile)
        if (tile === at || shade(tile, world.tick, world.seed) < .24) {
          world.terrain[tile] = 5
          changed(tile)
          count++
        }
      }
    }
  }
  if (power === 'quake' && (count || destroyed.size)) {
    world.houses = world.houses.filter(b => !destroyed.has(b.at))
    invalidateWater(world)
    reconcile(world)
    record(world, `Землетрясение изменило рельеф. Разрушено построек: ${destroyed.size}.`, 'disaster', 'ecology', [], at, { kind: power, destroyed: destroyed.size })
  }
  return count > 0 || destroyed.size > 0
}

export function stepEcology(world: World, changed: (at: number) => void) {
  if (world.tick % 8 !== 0) return
  const phase = season(world.tick)
  const towns = spatialGrid(world.villages, v => v.center)
  const villages = new Map(world.villages.map(v => [v.id, v]))
  const occupied = new Set(world.houses.map(b => b.at))
  const fires = new Set(world.fire)
  if (world.laws.regrowth && phase !== 'Зима') {
    for (let i = 0; i < 80; i++) {
      const at = Math.floor(shade(i, world.tick, world.seed + 19) * cells)
      if (world.terrain[at] !== 3 || occupied.has(at) || fires.has(at) ||
          !neighbors(at).some(tile => world.terrain[tile] === 4) ||
          towns.within(at, 5).length) continue
      world.terrain[at] = 4
      changed(at)
    }
  }
  if (world.laws.weather && world.tick >= 720 && world.tick % 240 === 0) {
    const summer = phase === 'Лето'
    const town = world.villages[Math.floor(shade(13, world.tick, world.seed) * world.villages.length)]
    if (town) {
      weather(world, town.center % size, Math.floor(town.center / size), 12, summer)
      record(world, `${summer ? 'Сухая гроза' : 'Дождь'} около ${villageName(town.id).toLowerCase()}.`, 'weather', 'ecology', [{ kind: 'village', id: town.id }], town.center, { summer })
    }
  }

  const wildlife = spatialGrid(world.animals, a => a.at)
  const removed = new Set<Animal>()
  const newborn: Animal[] = []
  for (const animal of world.animals) {
    if (removed.has(animal) || !land(world, animal.at) || fires.has(animal.at)) { removed.add(animal); continue }
    const roll = shade(animal.at, world.tick, world.seed)
    const paths = neighbors(animal.at).filter(at => land(world, at) && !fires.has(at))
    const prey = animal.kind === 'fox' && wildlife.within(animal.at, 2).find(other =>
      other.kind === 'grazer' && !removed.has(other) && within(animal.at, other.at, 1))
    if (prey) { removed.add(prey); animal.energy = Math.min(20, animal.energy + 7) }
    else if (animal.kind === 'grazer' && world.terrain[animal.at] === 3) {
      animal.energy = Math.min(20, animal.energy + (phase === 'Зима' ? 0 : 1))
    } else if (world.tick % 24 === 0) animal.energy--
    if (animal.energy === 0) { removed.add(animal); continue }
    if (paths.length) animal.at = paths[Math.floor(roll * paths.length)]
    if (phase === 'Весна' && animal.energy >= 18 && roll < .08 && world.animals.length + newborn.length < animalLimit &&
        !world.animals.some(other => other !== animal && other.at === animal.at)) {
      animal.energy -= 6
      newborn.push(identify(world, { ...animal, objectId: undefined, energy: 12 }))
    }
  }

  const hunt = world.tick % 16 === 0 ? spatialGrid(world.animals, a => a.at) : undefined
  for (const person of hunt ? world.people : []) {
    if (person.job !== 'food' || world.tick % 16 !== 0 || !isAdult(world, person)) continue
    const village = villages.get(person.village)
    if (!village || village.food >= 24) continue
    const prey = hunt?.within(person.at, 1).find(a => a.kind === 'grazer' && !removed.has(a))
    if (prey) { removed.add(prey); village.food += 5 }
  }
  world.animals = world.animals.filter(a => !removed.has(a)).concat(newborn)

  for (const p of world.people) {
    if (world.fever[p.id] >= 0 || !world.fever[p.id]) continue
    world.fever[p.id] += 8
    if (!world.fever[p.id]) delete world.fever[p.id]
  }
  const sources = world.people.filter(p => world.fever[p.id] > 0)
  const contacts = sources.length && world.tick % 24 === 0 ? spatialGrid(world.people, p => p.at) : undefined
  for (const p of sources) {
    const remaining = world.fever[p.id] - 8
    if (remaining <= 0) { world.fever[p.id] = -diseases.fever.recovery; continue }
    world.fever[p.id] = remaining
    p.health = Math.max(1, p.health - diseases.fever.healthLoss)
    if (world.tick % 24 !== 0) continue
    const contact = contacts?.within(p.at, 2).find(other => other.id !== p.id && !world.fever[other.id] &&
      shade(p.id, other.id + world.tick, world.seed) < .35)
    if (contact) world.fever[contact.id] = diseases.fever.duration
  }
}
