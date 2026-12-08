import { generateLandscape } from './generation.ts'
import { editorSession } from './editor.ts'
import { depositAt } from './spatial.ts'
import { canBuild, forage, legacyLandscape, setSurface, settingsDefault, trees } from './landscape.ts'
import type { GenerationSettings, Landscape } from './landscape.ts'
import { assignObjectIds } from './entities.ts'
import { groupedByVillage, spatialGrid } from './spatial.ts'
import { cells, neighbors, size } from './navigation.ts'
import { land, reach, searchLand, separation, shade, stateName, villageName } from './worldPrimitives.ts'
import { record } from './events.ts'
import { reconcile } from './reconcile.ts'
import { populationLimit, villageLimit } from './model.ts'
import { biomeAt, effects, surfaceAt } from './registries.ts'
import type { Deposit, MapKind, Settler, Village, World } from './model.ts'
export { land, reach, searchLand, separation, shade, stateName, villageName, terrainNames, weather, stateColors } from './worldPrimitives.ts'
export { populationLimit } from './model.ts'
export type { Job, MapKind, Settler, Village, World } from './model.ts'
export { reconcile } from './reconcile.ts'
export { cells, neighbors, size } from './navigation.ts'
import { agePopulation, evolveCulture, familyDefaults, findParents, inheritTrait, inheritedCulture, isAdult } from './society.ts'
import { diplomacyDefaults, stepDiplomacy } from './diplomacy.ts'
import { stepSailing, surveyDefaults } from './sailing.ts'
import { ecologyDefaults, populateFauna, stepEcology } from './ecology.ts'
import { capacity, chooseIndustry, performIndustry, planBuildings, seedDeposits, settlerDefaults, updateHealth, villageDefaults, workBonus } from './industry.ts'

function noise(x: number, y: number, span: number, seed: number) {
  const i = Math.floor(x / span), j = Math.floor(y / span)
  const dx = x / span - i, dy = y / span - j
  const u = dx * dx * (3 - 2 * dx), v = dy * dy * (3 - 2 * dy)
  const a = shade(i, j, seed) * (1 - u) + shade(i + 1, j, seed) * u
  const b = shade(i, j + 1, seed) * (1 - u) + shade(i + 1, j + 1, seed) * u
  return a * (1 - v) + b * v
}

export function makeWorld(seed = Math.floor(Math.random() * 1_000_000), kind: MapKind = 'archipelago', options?: GenerationSettings): World {
  if (options || !['archipelago', 'continents', 'island'].includes(kind)) {
    const generation = buildWorld(seed, kind, options ?? { ...settingsDefault, size })
    let step = generation.next()
    while (!step.done) step = generation.next()
    return step.value
  }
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

  return assembleWorld(seed, kind, size, terrain, legacyLandscape(terrain, size, seed), seedDeposits(terrain, seed), null)
}

function assembleWorld(seed: number, kind: MapKind, size: number, terrain: Uint8Array, layers: Landscape,
  deposits: Deposit[], generation: GenerationSettings | null): World {
  const world: World = { kind, size, generation, layers, fire: [], events: [], history: [], nextEventId: 1, seed, tick: 0,
    nextId: 1, nextObjectId: 1, terrain, villages: [], people: [], houses: [], ships: [], voyages: [], seaSurvey: surveyDefaults(),
    deposits, ...ecologyDefaults(), ...diplomacyDefaults() }
  if (kind !== 'blank') populateFauna(world)
  assignObjectIds(world)
  return world
}

export function* buildWorld(seed: number, kind: MapKind, options: GenerationSettings): Generator<number, World> {
  const map = yield* generateLandscape(seed, kind, options)
  return assembleWorld(seed, kind, map.size, map.terrain, map.layers, map.deposits, { ...options })
}

export async function makeWorldAsync(seed: number, kind: MapKind, options: GenerationSettings,
  signal: AbortSignal, progress: (value: number) => void) {
  const generation = buildWorld(seed, kind, options)
  for (;;) {
    if (signal.aborted) throw new DOMException('Генерация отменена.', 'AbortError')
    const step = generation.next()
    if (step.done) { progress(100); return step.value }
    progress(step.value)
    await new Promise(resolve => setTimeout(resolve, 0))
  }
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
  if (parents) record(world, `В поселении №${village.id} родился житель №${world.nextId - 1}.`, 'birth', 'society', [{ kind: 'person', id: world.nextId - 1 }, { kind: 'village', id: village.id }], at, { firstParent: parents[0].id, secondParent: parents[1].id })
}

export function settle(world: World, at: number, amount = 4, independent = false) {
  if (!land(world, at) || world.people.length >= populationLimit) return
  const existing = reach(world, at, 24, cell => world.villages.some(v => v.center === cell))
  const village = world.villages.find(v => v.center === existing?.at)
  if (village) {
    if (independent) return
    for (let i = 0; i < amount && world.people.length < populationLimit; i++) addPerson(world, village, at)
    return village
  }
  if (world.villages.length >= villageLimit || (world.generation && !canBuild(world, at))) return
  const founded = { id: world.nextId, state: world.nextId++, ...villageDefaults(), center: at, wood: 0, food: 12 }
  world.villages.push(founded)
  for (let i = 0; i < amount && world.people.length < populationLimit; i++) {
    const nearby = [at, ...neighbors(at, world.size)].filter(cell => land(world, cell))
    addPerson(world, founded, nearby[i % nearby.length])
  }
  record(world, `Основано ${villageName(founded.id).toLowerCase()}.`, 'settlement', 'world', [{ kind: 'village', id: founded.id }], at, { state: founded.state })
  return founded
}


export function paint(world: World, x: number, y: number, radius: number, tile: number, changed: (at: number) => void) {
  if (x < 0 || y < 0 || x >= world.size || y >= world.size || !surfaceAt(tile)) return false
  return editorSession(world, changed).edit({ tool: 'surface', value: tile, points: [y * world.size + x], radius }, false)
}

export function stepWorld(world: World, changed: (at: number) => void) {
  world.tick++
  stepEcology(world, changed)
  stepDiplomacy(world)
  stepSailing(world)
  if (world.tick % effects.fire.period === 0) advanceFire(world, changed)
  const residents = groupedByVillage(world.people)
  const buildings = groupedByVillage(world.houses)
  const villages = new Map(world.villages.map(v => [v.id, v]))
  if (world.tick % 8 === 1) {
    const occupied = new Set(world.houses.map(b => b.at))
    const offset = Math.floor(world.tick / 8) * 4
    for (let i = 0; i < Math.min(4, world.villages.length); i++) {
      const v = world.villages[(offset + i) % world.villages.length]
      planBuildings(world, v, residents.get(v.id)?.length ?? 0, occupied)
    }
  }

  const embarked = new Set(world.ships.flatMap(s => s.passengers))
  let searchesLeft = Math.min(24, Math.max(8, Math.ceil(world.people.length / 128)))
  for (let index = 0; index < world.people.length; index++) {
    const p = world.people[((world.people.length > 96 ? world.tick * 37 : world.tick) + index) % world.people.length]
    if (embarked.has(p.id) || !isAdult(world, p)) continue
    const village = villages.get(p.village) ?? world.villages.find(v => v.id === p.village)!
    const local = buildings.get(village.id) ?? []
    if (world.fever[p.id] > 0 && (world.tick + p.id) % 8 >= 4) continue
    if (world.generation && p.route.length) {
      const cost = surfaceAt(world.terrain[p.at]).cost
      if (cost > 1 && (world.tick + p.id) % cost !== 0) continue
    }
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
      if (p.job === 'wood' && trees(world, p.at)) {
        const limit = local.some(b => b.kind === 'store' && b.level) ? 120 : 38
        village.wood = Math.min(limit, village.wood + 3 + Number(p.skills.wood >= 20) + workBonus(p, village, 'axe'))
        const timber = depositAt(world, p.at)
        if (timber?.kind === 'wood') timber.remaining = Math.max(0, timber.remaining - 3)
        if (world.terrain[p.at] === 4) setSurface(world, p.at, 3, true)
        world.layers.vegetation[p.at] = Math.min(world.layers.vegetation[p.at], 130)
        changed(p.at)
        p.skills.wood = Math.min(100, p.skills.wood + 1)
      } else if (p.job === 'food' && forage(world, p.at)) {
        const limit = local.some(b => b.kind === 'store' && b.level) ? 240 : 65
        const plants = depositAt(world, p.at)
        const extra = plants?.kind === 'food' && plants.remaining > 0
        if (extra) plants.remaining--
        village.food = Math.min(limit, village.food + 2 + Number(extra) + Number(p.skills.food >= 20))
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
      const food = reach(world, p.at, 32, at => forage(world, at) && at !== p.at &&
        separation(at, village.center, world.size) <= 18 && shade(at, world.tick, world.seed) > .81)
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
    if (world.generation) for (const person of people) {
      const heat = world.layers.temperature[person.at]
      const exposure = biomeAt(world.layers.biome[person.at]).adaptation + Number(heat < 42 || heat > 228)
      if (exposure > 1) person.health = Math.max(1, person.health - exposure + 1)
    }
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
    const to = reach(world, p.at, 32, at => trees(world, at) && separation(at, village.center, world.size) <= 30)
    return to && { ...to, job: 'wood' as const }
  }
}

function advanceFire(world: World, changed: (at: number) => void) {
  const burning = new Set(world.fire.filter(at => land(world, at)))
  if (!burning.size) { world.fire = []; return }
  const buildings = new Set(world.houses.map(h => h.at))
  const next = new Set<number>()
  for (const at of burning) {
    if (trees(world, at)) {
      if (world.terrain[at] === 4) setSurface(world, at, 3, true)
      world.layers.vegetation[at] = 0
      changed(at)
    }
    for (const cell of neighbors(at, world.size)) {
      if (next.size < 512 && !burning.has(cell) && (trees(world, cell) || buildings.has(cell))) next.add(cell)
    }
  }
  world.houses = world.houses.filter(h => !burning.has(h.at))
  world.fire = [...next]
  reconcile(world)
}

function civilizations(world: World) {
  if (world.villages.length >= 24) return
  const towns = spatialGrid(world.villages, v => v.center, world.size)
  const byTown = groupedByVillage(world.people)
  const embarked = new Set(world.ships.flatMap(s => s.passengers))
  for (const village of world.villages) {
    const residents = (byTown.get(village.id) ?? []).filter(p => isAdult(world, p) && !embarked.has(p.id))
    if (residents.length < 10 || village.food < 24 || world.villages.length >= 24) continue
    const site = reach(world, village.center, 38, at => (world.generation ? canBuild(world, at) : world.terrain[at] === 3) &&
      towns.within(at, 28).every(v => separation(v.center, at, world.size) >= 28) &&
      neighbors(at, world.size).some(tile => trees(world, tile)))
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
    record(world, `${stateName(village.state)} основал ${villageName(colony.id).toLowerCase()}.`, 'settlement', 'world', [{ kind: 'village', id: colony.id }], site.at, { state: colony.state })
    break
  }

}
