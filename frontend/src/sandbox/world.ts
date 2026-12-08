import { cells, manhattan, neighbors, searchGrid, size } from './navigation.ts'
export { cells, neighbors, size } from './navigation.ts'
import { agePopulation, evolveCulture, familyDefaults, findParents, inheritTrait, inheritedCulture, isAdult } from './society.ts'
import { cleanDiplomacy, diplomacyDefaults, stepDiplomacy } from './diplomacy.ts'
import { invalidateWater, rerouteSailing, stepSailing, surveyDefaults } from './sailing.ts'
import type { Vessel, VoyageLog, SurveyProgress } from './sailing.ts'
import { cleanEcology, ecologyDefaults, populateFauna, stepEcology } from './ecology.ts'
import { capacity, chooseIndustry, cleanIndustry, performIndustry, planBuildings, seedDeposits, settlerDefaults, updateHealth, villageDefaults, workBonus } from './industry.ts'
import type { Building, Deposit } from './industry.ts'

export const populationLimit = 96
export const terrainNames = ['Океан', 'Мелководье', 'Песок', 'Трава', 'Лес', 'Камень']
export type Job = 'wood' | 'food' | 'build' | 'scout' | 'stone' | 'mine' | 'craft' | 'farm'
export type Settler = { id: number; village: number; at: number; job: Job; route: number[] } & ReturnType<typeof settlerDefaults> & ReturnType<typeof familyDefaults>
export type MapKind = 'archipelago' | 'continents' | 'island'
export const stateColors = ['#efbf75', '#86cfbc', '#db92bf', '#98b4ef', '#db967c']
export const villageName = (id: number) => `Поселение №${id}`
export const stateName = (id: number) => `Союз №${id}`
export type Village = { state: number; id: number; center: number; wood: number; food: number } & ReturnType<typeof villageDefaults>
export type World = {
  kind: MapKind; fire: number[]; events: string[]; seed: number; tick: number; nextId: number; terrain: Uint8Array
  villages: Village[]; people: Settler[]; houses: Building[]; deposits: Deposit[]; ships: Vessel[]; voyages: VoyageLog[]; seaSurvey: SurveyProgress
} & ReturnType<typeof ecologyDefaults> & ReturnType<typeof diplomacyDefaults>

export function shade(x: number, y: number, seed: number) {
  let n = Math.imul(x + seed, 374761393) + Math.imul(y, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

function noise(x: number, y: number, span: number, seed: number) {
  const i = Math.floor(x / span), j = Math.floor(y / span)
  const dx = x / span - i, dy = y / span - j
  const u = dx * dx * (3 - 2 * dx), v = dy * dy * (3 - 2 * dy)
  const a = shade(i, j, seed) * (1 - u) + shade(i + 1, j, seed) * u
  const b = shade(i, j + 1, seed) * (1 - u) + shade(i + 1, j + 1, seed) * u
  return a * (1 - v) + b * v
}

export function makeWorld(seed = Math.floor(Math.random() * 1_000_000), kind: MapKind = 'archipelago'): World {
  const terrain = new Uint8Array(cells)
  const archipelago = [
    [205, 244, 139, 102, -.43], [362, 318, 83, 105, .52],
    [346, 119, 68, 51, -.4], [113, 114, 52, 37, .1],
    [111, 371, 59, 35, .43], [269, 417, 34, 20, -.35],
    [433, 201, 36, 25, .6], [419, 422, 30, 20, -.5],
  ]
  const shapes = kind === 'island' ? [[256, 256, 202, 183, -.37]] :
    kind === 'continents' ? [[145, 251, 103, 194, -.19], [377, 254, 99, 176, -.16]] : archipelago
  const islands = shapes.map(([x, y, rx, ry, angle], i) => ({
    x: x + (shade(i, 2, seed) - .5) * 25, y: y + (shade(i, 3, seed) - .5) * 22,
    rx, ry, cos: Math.cos(angle), sin: Math.sin(angle),
  }))
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let elevation = -10
      for (const island of islands) {
        const dx = x - island.x, dy = y - island.y
        elevation = Math.max(elevation, 1 - Math.hypot(
          (dx * island.cos + dy * island.sin) / island.rx,
          (dy * island.cos - dx * island.sin) / island.ry,
        ))
      }
      elevation += (noise(x, y, 34, seed) - .5) * .64 + (noise(x, y, 10, seed + 7) - .5) * .19
      const growth = noise(x, y, 22, seed + 33) * .8 + noise(x, y, 5, seed + 31) * .2
      const rocky = noise(x, y, 35, seed + 99)
      terrain[y * size + x] = elevation < -.115 ? 0 : elevation < 0 ? 1 :
        elevation < .052 ? 2 : elevation > .45 && rocky > .63 ? 5 : growth > .48 ? 4 : 3
    }
  }

  const world: World = { kind, fire: [], events: [], seed, tick: 0, nextId: 1, terrain, villages: [], people: [],
    houses: [], ships: [], voyages: [], seaSurvey: surveyDefaults(), deposits: seedDeposits(terrain, seed), ...ecologyDefaults(), ...diplomacyDefaults() }
  populateFauna(world)
  return world
}

export function land(world: World, at: number) {
  return world.terrain[at] >= 2 && world.terrain[at] < 5
}


function addPerson(world: World, village: Village, at: number, parents?: readonly [Settler, Settler]) {
  const family = familyDefaults(!parents)
  const person = settlerDefaults(world.tick)
  if (parents) {
    family.parents = parents.map(p => p.id)
    person.trait = inheritTrait(world, parents)
    for (const p of parents) {
      const partner = parents.find(other => other.id !== p.id)!
      const previous = world.people.find(other => other.id === p.partner)
      if (previous && previous.id !== partner.id && previous.partner === p.id) previous.partner = null
      p.lastChild = world.tick
      p.partner = partner.id
    }
  }
  world.people.push({ id: world.nextId++, village: village.id, at, job: 'food', route: [], ...person, ...family })
  if (parents) record(world, `В поселении №${village.id} родился житель №${world.nextId - 1}.`)
}

export function settle(world: World, at: number, amount = 4) {
  if (!land(world, at) || world.people.length >= populationLimit) return
  const existing = reach(world, at, 24, cell => world.villages.some(v => v.center === cell))
  const village = world.villages.find(v => v.center === existing?.at)
  if (village) {
    for (let i = 0; i < amount && world.people.length < populationLimit; i++) addPerson(world, village, at)
    return village
  }
  if (world.villages.length >= 512) return
  const founded = { id: world.nextId, state: world.nextId++, ...villageDefaults(), center: at, wood: 0, food: 12 }
  world.villages.push(founded)
  for (let i = 0; i < amount && world.people.length < populationLimit; i++) {
    const nearby = [at, ...neighbors(at)].filter(cell => land(world, cell))
    addPerson(world, founded, nearby[i % nearby.length])
  }
  record(world, `Основано ${villageName(founded.id).toLowerCase()}.`)
  return founded
}

export function searchLand(world: World, from: number, radius: number, match: (at: number) => boolean,
  budget = 1 + 2 * radius * (radius + 1), destination?: number) {
  return searchGrid({ starts: [from], passable: at => land(world, at), radius, goal: match, budget,
    lowerBound: destination === undefined ? undefined : at => manhattan(at, destination) })
}

export function reach(world: World, from: number, radius: number, match: (at: number) => boolean) {
  const result = searchLand(world, from, radius, match)
  return result.status === 'found' ? result : undefined
}

export function reconcile(world: World) {
  const embarked = new Set(world.ships.flatMap(s => s.passengers))
  const occupied = new Set(world.people.filter(p => land(world, p.at)).map(p => p.at))
  world.people = world.people.filter(person => {
    if (land(world, person.at)) return true
    const bank = neighbors(person.at).find(at => land(world, at) && !occupied.has(at))
    if (bank === undefined) return embarked.has(person.id)
    person.at = bank
    person.route = []
    person.work = null
    occupied.add(bank)
    return true
  })
  world.houses = world.houses.filter(b => land(world, b.at) && (b.deposit === null ||
    world.terrain[b.deposit] >= 2))
  cleanIndustry(world)
  cleanEcology(world)
  rerouteSailing(world)
  world.villages = world.villages.filter(v => world.people.some(p => p.village === v.id) ||
    world.houses.some(h => h.village === v.id))
  cleanDiplomacy(world)
  for (const village of world.villages) {
    if (!land(world, village.center)) {
      village.center = world.people.find(p => p.village === village.id && land(world, p.at))?.at ??
        world.houses.find(h => h.village === village.id)?.at ?? village.center
    }
  }
}

export function paint(world: World, x: number, y: number, radius: number, tile: number, changed: (at: number) => void) {
  let topologyChanged = false
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy > radius * radius) continue
      const cx = x + dx, cy = y + dy
      if (cx < 0 || cx >= size || cy < 0 || cy >= size) continue
      const at = cy * size + cx
      if (world.terrain[at] === tile) continue
      topologyChanged ||= tile < 2 || tile === 5 || world.terrain[at] < 2 || world.terrain[at] === 5
      world.terrain[at] = tile
      changed(at)
    }
  }
  if (!topologyChanged) return
  invalidateWater(world)
  if (tile < 2 || tile === 5) reconcile(world)
  else if (world.ships.length) rerouteSailing(world)
}

export function stepWorld(world: World, changed: (at: number) => void) {
  world.tick++
  stepEcology(world, changed)
  stepDiplomacy(world)
  stepSailing(world)
  if (world.tick % 8 === 0) advanceFire(world, changed)
  const residents = new Map<number, Settler[]>()
  const buildings = new Map<number, Building[]>()
  const villages = new Map(world.villages.map(v => [v.id, v]))
  for (const p of world.people) {
    const group = residents.get(p.village) ?? []
    group.push(p)
    residents.set(p.village, group)
  }
  for (const b of world.houses) {
    const group = buildings.get(b.village) ?? []
    group.push(b)
    buildings.set(b.village, group)
  }
  if (world.tick % 8 === 1) {
    const occupied = new Set(world.houses.map(b => b.at))
    const offset = Math.floor(world.tick / 8) * 4
    for (let i = 0; i < Math.min(4, world.villages.length); i++) {
      const v = world.villages[(offset + i) % world.villages.length]
      planBuildings(world, v, residents.get(v.id)?.length ?? 0, occupied)
    }
  }

  const embarked = new Set(world.ships.flatMap(s => s.passengers))
  let searchesLeft = 8
  for (let index = 0; index < world.people.length; index++) {
    const p = world.people[(world.tick + index) % world.people.length]
    if (embarked.has(p.id) || !isAdult(world, p)) continue
    const village = villages.get(p.village) ?? world.villages.find(v => v.id === p.village)!
    const local = buildings.get(village.id) ?? []
    if (world.fever[p.id] > 0 && (world.tick + p.id) % 8 >= 4) continue
    const next = p.route.pop()
    if (next !== undefined && !land(world, next)) {
      if (searchesLeft <= 0) { p.route.push(next); continue }
      searchesLeft--
      const destination = p.route[0] ?? next
      const replacement = searchLand(world, p.at, 55, at => at === destination, undefined, destination)
      p.route = replacement.status === 'found' ? replacement.route : []
      if (replacement.status === 'found') continue
      p.work = null
    } else if (next !== undefined) {
      p.at = next
      if (p.route.length) continue
    }
    if (p.work !== null && p.work === p.at && (world.tick + p.id) % 4 === 0) {
      if (p.job === 'wood' && world.terrain[p.at] === 4) {
        const limit = local.some(b => b.kind === 'store' && b.level) ? 120 : 38
        village.wood = Math.min(limit, village.wood + 3 + Number(p.skills.wood >= 20) + workBonus(p, village, 'axe'))
        world.terrain[p.at] = 3
        changed(p.at)
        p.skills.wood = Math.min(100, p.skills.wood + 1)
      } else if (p.job === 'food' && world.terrain[p.at] === 3) {
        const limit = local.some(b => b.kind === 'store' && b.level) ? 240 : 65
        village.food = Math.min(limit, village.food + 2 + Number(p.skills.food >= 20))
        p.skills.food = Math.min(100, p.skills.food + 1)
      } else performIndustry(world, p, village, local)
      p.work = null
      continue
    }
    if (p.work !== null || searchesLeft <= 0 || (world.tick + p.id) % 4 !== 0) continue
    searchesLeft--

    const wood = village.wood < 32 && (village.food >= 5 || p.id % 3 !== 0)
    const timber = reachWood(p, village, wood)
    const focus = chooseIndustry(world, p, village, local, Boolean(timber))
    const target = focus ?? timber ?? (() => {
      const food = reach(world, p.at, 32, at => world.terrain[at] === 3 && at !== p.at &&
        separation(at, village.center) <= 18 && shade(at, world.tick, world.seed) > .81)
      return food && { ...food, job: 'food' as const }
    })()
    if (target) {
      p.job = target.job
      p.route = target.route
      p.work = target.at
    }
  }

  if (world.tick % 32 !== 0) return
  const losses = world.tick % 96 === 0 && agePopulation(world, embarked)
  const living = losses ? new Set(world.people.map(p => p.id)) : null
  if (losses) reconcile(world)
  for (const village of world.villages) {
    const people = (residents.get(village.id) ?? []).filter(p => !living || living.has(p.id))
    const housing = (buildings.get(village.id) ?? []).reduce((total, b) => total + capacity(b), 0)
    village.food = Math.max(0, village.food - Math.ceil(people.length / 2))
    updateHealth(village, people)
    evolveCulture(world, village)
    if (people.length < housing && village.food >= 10 && world.people.length < populationLimit) {
      const parents = findParents(world, people, embarked)
      if (parents) {
        village.food -= 8
        addPerson(world, village, village.center, parents)
      }
    }
  }
  if (world.tick % 96 === 0) civilizations(world)

  function reachWood(p: Settler, village: Village, wanted: boolean) {
    if (p.profession !== 'wood' && (!wanted || p.profession !== 'auto')) return
    const to = reach(world, p.at, 32, at => world.terrain[at] === 4 && separation(at, village.center) <= 30)
    return to && { ...to, job: 'wood' as const }
  }
}

export function record(world: World, message: string) {
  world.events.unshift(message)
  world.events.length = Math.min(world.events.length, 20)
}

export function weather(world: World, x: number, y: number, radius: number, ignite: boolean) {
  const fire = new Set(world.fire)
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy > radius * radius || x + dx < 0 || x + dx >= size ||
          y + dy < 0 || y + dy >= size) continue
      const at = (y + dy) * size + x + dx
      if (!ignite) fire.delete(at)
      else if (fire.size < 512 && (world.terrain[at] === 4 || world.houses.some(h => h.at === at))) fire.add(at)
    }
  }
  world.fire = [...fire]
}

function advanceFire(world: World, changed: (at: number) => void) {
  const burning = new Set(world.fire.filter(at => land(world, at)))
  if (!burning.size) { world.fire = []; return }
  const buildings = new Set(world.houses.map(h => h.at))
  const next = new Set<number>()
  for (const at of burning) {
    if (world.terrain[at] === 4) { world.terrain[at] = 3; changed(at) }
    for (const cell of neighbors(at)) {
      if (next.size < 512 && !burning.has(cell) && (world.terrain[cell] === 4 || buildings.has(cell))) next.add(cell)
    }
  }
  world.houses = world.houses.filter(h => !burning.has(h.at))
  world.fire = [...next]
  reconcile(world)
}

function civilizations(world: World) {
  for (const village of [...world.villages]) {
    const residents = world.people.filter(p => p.village === village.id && isAdult(world, p) && !world.ships.some(s => s.passengers.includes(p.id)))
    if (residents.length < 10 || village.food < 24 || world.villages.length >= 24) continue
    const site = reach(world, village.center, 38, at => world.terrain[at] === 3 &&
      world.villages.every(v => separation(v.center, at) >= 28) &&
      neighbors(at).some(tile => world.terrain[tile] === 4))
    if (!site) continue
    village.food -= 16
    const colony = { id: world.nextId++, center: site.at, state: village.state, ...villageDefaults(), culture: inheritedCulture(village), food: 16, wood: 0 }
    world.villages.push(colony)
    for (const resident of residents.slice(0, 3)) {
      const travel = reach(world, resident.at, 55, at => at === site.at)
      if (!travel) continue
      resident.village = colony.id
      resident.route = travel.route
      resident.job = 'food'
      resident.work = null
      resident.assigned = null
    }
    if (!world.people.some(p => p.village === colony.id)) {
      world.villages.pop()
      village.food += 16
      continue
    }
    record(world, `${stateName(village.state)} основал ${villageName(colony.id).toLowerCase()}.`)
    break
  }

}

export function separation(a: number, b: number) {
  return Math.hypot(a % size - b % size, (a / size | 0) - (b / size | 0))
}
