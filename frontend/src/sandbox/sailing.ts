import { forage, sea, trees } from './landscape.ts'
import { depositAt } from './spatial.ts'
import { identify } from './entities.ts'
import { record } from './events.ts'
import { manhattan, searchGrid } from './navigation.ts'
import { hasExpertise, inheritedCulture, isAdult, shareKnowledge, teach } from './society.ts'
import { atWar } from './diplomacy.ts'
import { land, neighbors, reach, separation, villageName } from './worldPrimitives.ts'
import type { SurveyProgress, Vessel, VoyageLog, Village, World } from './model.ts'
import { villageDefaults } from './industry.ts'
import type { Building } from './industry.ts'

import { shipLimit } from './model.ts'
import { missionNames } from './registries.ts'
export { shipLimit } from './model.ts'
export { missionNames, voyageStates } from './registries.ts'
export type { SurveyProgress, Vessel, VoyageLog, VoyageState } from './model.ts'

const channel = sea
const routeLimit = 192

export function berth(world: World, dock: Building) {
  return neighbors(dock.at, world.size).filter(at => channel(world, at))
}

export function searchWater(world: World, starts: readonly number[], goal: (at: number, distance: number) => boolean,
  radius = routeLimit, budget = 32_768, ends?: readonly number[]) {
  // For a known endpoint, prune branches that cannot finish within the step radius.
  const lowerBound = ends?.length ? (at: number) => {
    let best = Infinity
    for (const end of ends) best = Math.min(best, manhattan(at, end, world.size))
    return best
  } : undefined
  return searchGrid({ size: world.size, starts, passable: at => channel(world, at), goal, radius, budget, lowerBound })
}

function planned(home: number, dock: Building, kind: Vessel['kind'], destination: number,
  trip: Extract<ReturnType<typeof searchWater>, { status: 'found' }>, passengers: number[] = []): Vessel {
  return { kind, home, origin: dock.at, destination, status: 'PLANNED', at: trip.from, route: trip.route,
    passengers, food: kind === 'colony' ? 16 : 0, wood: kind === 'colony' ? 8 : 0, travelled: 0,
    replan: false, retries: 0, retryAt: 0, reason: '' }
}

export const surveyDefaults = (): SurveyProgress => ({ completed: [], origin: null, processed: 0 })

type IslandSurvey = {
  labels: Uint32Array
  queue: Int32Array
  label: number
  head: number
  tail: number
}
const islandSurveys = new WeakMap<World, IslandSurvey>()

export function invalidateWater(world: World) {
  world.seaSurvey = surveyDefaults()
  islandSurveys.delete(world)
}

function startSurvey(survey: IslandSurvey, origin: number) {
  survey.labels[origin] = ++survey.label
  survey.queue[0] = origin
  survey.head = 0
  survey.tail = 1
}

function advanceSurvey(world: World, survey: IslandSurvey, visits: number) {
  const until = Math.min(world.terrain.length, survey.head + visits)
  while (survey.head < survey.tail && survey.head < until) {
    for (const next of neighbors(survey.queue[survey.head++], world.size)) {
      if (survey.labels[next] || !land(world, next)) continue
      survey.labels[next] = survey.label
      survey.queue[survey.tail++] = next
    }
  }
}

function* rebuildSurvey(world: World): Generator<void, IslandSurvey> {
  const survey: IslandSurvey = {
    labels: new Uint32Array(world.terrain.length), queue: new Int32Array(world.terrain.length), label: 0, head: 0, tail: 0,
  }
  // Each completed label is distinct, so replay visits at most the cells of the map.
  for (const origin of world.seaSurvey.completed) {
    if (survey.labels[origin]) continue
    startSurvey(survey, origin)
    while (survey.head < survey.tail) {
      advanceSurvey(world, survey, 4096)
      yield
    }
  }
  const { origin, processed } = world.seaSurvey
  if (origin !== null && !survey.labels[origin]) {
    startSurvey(survey, origin)
    while (survey.head < survey.tail && survey.head < processed) {
      advanceSurvey(world, survey, Math.min(4096, processed - survey.head))
      yield
    }
  }
  islandSurveys.set(world, survey)
  return survey
}

export async function prepareSailing(world: World, signal: AbortSignal) {
  if (islandSurveys.has(world) || (!world.seaSurvey.completed.length && world.seaSurvey.origin === null)) return
  const rebuild = rebuildSurvey(world)
  while (!signal.aborted && !rebuild.next().done) {
    await new Promise(resolve => setTimeout(resolve, 0))
  }
}

function homeIsland(world: World, home: number) {
  let survey = islandSurveys.get(world)
  if (!survey) {
    const rebuild = rebuildSurvey(world)
    let step = rebuild.next()
    while (!step.done) step = rebuild.next()
    survey = step.value
  }
  if (survey.head === survey.tail && !survey.labels[home]) {
    if (world.seaSurvey.completed.length >= 512) {
      invalidateWater(world)
      return
    }
    startSurvey(survey, home)
    world.seaSurvey.origin = home
  }
  advanceSurvey(world, survey, 4096)
  if (world.seaSurvey.origin !== null) {
    world.seaSurvey.processed = survey.head
    if (survey.head === survey.tail) {
      world.seaSurvey.completed.push(world.seaSurvey.origin)
      world.seaSurvey.origin = null
      world.seaSurvey.processed = 0
    }
  }
  const label = survey.labels[home]
  if (!label || (label === survey.label && survey.head < survey.tail)) return
  const labels = survey.labels
  return (at: number) => labels[at] === label
}

function launch(world: World, home: Village, dock: Building) {
  const start = berth(world, dock)
  if (!start.length || world.ships.some(s => s.home === home.id)) return
  const residents = world.people.filter(p => p.village === home.id && isAdult(world, p) && !world.fever[p.id])
  if (home.food >= 26 && home.wood >= 8 && residents.length >= 8 &&
      world.villages.length + world.ships.filter(s => s.kind === 'colony').length < 24) {
    const island = homeIsland(world, dock.at)
    let landing = -1
    const trip = island && searchWater(world, start, (at, distance) => {
      if (distance < 8) return false
      landing = neighbors(at, world.size).find(shore => land(world, shore) && !island(shore) &&
        world.villages.every(v => separation(v.center, shore, world.size) > 25) &&
        world.ships.every(s => s.kind !== 'colony' || separation(s.destination, shore, world.size) > 25) &&
        neighbors(shore, world.size).some(tile => forage(world, tile) || trees(world, tile))) ?? -1
      return landing >= 0
    })
    if (trip && trip.status === 'found') {
      const passengers = residents.filter(p => p.assigned === null &&
        reach(world, p.at, 34, at => at === dock.at)).slice(0, 3)
      if (passengers.length >= 2) {
        home.food -= 16
        home.wood -= 8
        for (const p of passengers) {
          p.route = []
          p.work = null
        }
        world.ships.push(identify(world, planned(home.id, dock, 'colony', landing, trip, passengers.map(p => p.id))))
        record(world, `Из ${villageName(home.id).toLowerCase()} вышло судно переселенцев.`, 'voyage', 'sailing', [{ kind: 'village', id: home.id }], dock.at, { status: 'PLANNED', destination: landing })
        return
      }
    }
  }

  if (home.food >= 24) {
    const destinations = new Map<number, number>()
    for (const candidate of world.houses) {
      if (candidate.kind !== 'port' || !candidate.level || candidate.village === home.id ||
          separation(candidate.at, dock.at, world.size) > 165) continue
      const partner = world.villages.find(v => v.id === candidate.village)
      if (!partner || atWar(world, home.state, partner.state) || partner.food >= home.food - 8 || (partner.wood < 5 && partner.ore < 3)) continue
      for (const water of berth(world, candidate)) destinations.set(water, candidate.at)
    }
    const trip = destinations.size && searchWater(world, start, at => destinations.has(at))
    if (trip && trip.status === 'found') {
      const destination = destinations.get(trip.route[0] ?? trip.from)!
      world.ships.push(identify(world, planned(home.id, dock, 'trade', destination, trip)))
      return
    }
  }
  if (home.food < 76) {
    const trip = searchWater(world, start, (at, distance) => distance >= 4 &&
      (world.generation ? (depositAt(world, at)?.kind === 'fish' && (depositAt(world, at)?.remaining ?? 0) > 0) :
        world.terrain[at] === 0 || distance >= 8))
    if (trip.status === 'found') world.ships.push(identify(world, planned(home.id, dock, 'fish', trip.at, trip)))
  }
}

export function portLabel(world: World, dock: Building) {
  const ship = world.ships.find(s => s.home === dock.village)
  return ` · ${ship ? `${missionNames[ship.kind]}, ${ship.status === 'RETURNING' ? 'возвращается' : ship.status === 'LOST' ? 'ожидает спасения' : 'в пути'}` :
    berth(world, dock).length ? 'маршрут выбирается автоматически' : 'выход к морю перекрыт'}`
}

function finish(world: World, ship: Vessel, status: VoyageLog['status'], reason: string) {
  ship.status = status
  ship.reason = reason
  world.voyages.unshift({ tick: world.tick, home: ship.home, origin: ship.origin, destination: ship.destination,
    kind: ship.kind, status, reason })
  world.voyages.length = Math.min(world.voyages.length, 20)
  record(world, `${status === 'LOST' ? 'Судно потеряно' : status === 'CANCELLED' ? 'Рейс отменён' : 'Рейс завершён'}. ${reason}`,
    'voyage', 'sailing', [{ kind: 'village', id: ship.home }], ship.at, { status, kind: ship.kind, destination: ship.destination })
  return false
}

function crew(world: World, ship: Vessel) {
  return world.people.filter(p => ship.passengers.includes(p.id))
}

function disembark(world: World, ship: Vessel, home: Village) {
  const people = crew(world, ship)
  if (!people.length) return true
  const safe = land(world, home.center) ? home.center :
    people.find(p => land(world, p.at))?.at ?? neighbors(ship.at, world.size).find(at => land(world, at)) ??
    world.terrain.findIndex((_type, at) => land(world, at))
  if (safe === -1) return false
  if (!land(world, home.center)) home.center = safe
  for (const p of people) {
    p.at = safe
    p.route = []
    p.work = null
  }
  return true
}

function cancel(world: World, ship: Vessel, home: Village, lost: boolean, reason: string) {
  if (!lost) {
    home.food = Math.min(240, home.food + ship.food)
    home.wood = Math.min(120, home.wood + ship.wood)
  }
  ship.food = 0
  ship.wood = 0
  if (disembark(world, ship, home)) return finish(world, ship, lost ? 'LOST' : 'CANCELLED', reason)
  if (ship.status !== 'LOST') finish(world, ship, 'LOST', reason)
  ship.route = []
  ship.retryAt = world.tick + 32
  return true
}

function endpoints(world: World, ship: Vessel, dock: Building) {
  if (ship.status === 'RETURNING') return berth(world, dock)
  if (ship.kind === 'fish') return [ship.destination].filter(at => channel(world, at))
  if (ship.kind === 'colony') return land(world, ship.destination) ?
    neighbors(ship.destination, world.size).filter(at => channel(world, at)) : []
  const target = world.houses.find(b => b.at === ship.destination && b.kind === 'port' && b.level)
  return target ? berth(world, target) : []
}

function planAgain(world: World, ship: Vessel, home: Village, dock: Building) {
  const ends = endpoints(world, ship, dock)
  const result = ends.length ? searchWater(world, [ship.at], at => ends.includes(at), routeLimit, 8192 * (ship.retries + 1), ends) : undefined
  if (result?.status === 'found') {
    ship.route = result.route
    ship.replan = false
    ship.retries = 0
    return true
  }
  if (result?.status === 'budget_exhausted' && ship.retries < 2) {
    ship.retries++
    ship.retryAt = world.tick + 8
    return true
  }
  const reason = result?.status === 'budget_exhausted' ? 'Исчерпан бюджет поиска морского пути.' : 'Нет доступного морского пути.'
  if (ship.status !== 'RETURNING') {
    ship.status = 'RETURNING'
    ship.reason = reason
    ship.replan = true
    ship.retries = 0
    return true
  }
  return cancel(world, ship, home, true, ship.reason || reason)
}

function arrive(world: World, ship: Vessel, home: Village) {
  if (ship.status === 'RETURNING') {
    if (ship.reason) return cancel(world, ship, home, false, ship.reason)
    if (ship.kind === 'fish') {
      const stock = depositAt(world, ship.destination)
      const capacity = 14 + (hasExpertise(home, 'sea') ? 5 : 0)
      const catchSize = stock?.kind === 'fish' ? Math.min(stock.remaining, capacity) : world.generation ? 0 : capacity
      if (stock?.kind === 'fish') stock.remaining -= catchSize
      home.food = Math.min(240, home.food + catchSize)
      teach(world, home, 'sea', 3)
      record(world, `${villageName(home.id)} получило рыбу с промысла.`, 'voyage', 'sailing', [{ kind: 'village', id: home.id }], ship.at, { action: 'fishing' })
    }
    return finish(world, ship, 'COMPLETED', 'Судно вернулось в порт.')
  }
  if (ship.kind === 'colony') {
    const passengers = crew(world, ship)
    const landing = ship.destination
    if (!land(world, landing) || !neighbors(landing, world.size).includes(ship.at) || !passengers.length ||
        world.villages.some(v => separation(v.center, landing, world.size) <= 25)) {
      ship.status = 'RETURNING'
      ship.reason = 'Место высадки недоступно.'
      ship.replan = true
      return true
    }
    const id = world.nextId++
    world.villages.push({ ...villageDefaults(), culture: inheritedCulture(home), id, state: home.state,
      center: landing, food: ship.food, wood: ship.wood })
    for (const p of passengers) {
      p.village = id
      p.at = landing
      p.route = []
      p.work = null
      p.assigned = null
    }
    record(world, `${villageName(id)} основано переселенцами на другом острове.`, 'settlement', 'sailing', [{ kind: 'village', id }], landing, { state: home.state })
    return finish(world, ship, 'COMPLETED', 'Переселенцы высадились.')
  }
  if (ship.kind === 'trade') {
    const destination = world.houses.find(b => b.at === ship.destination && b.kind === 'port' && b.level)
    const partner = destination && world.villages.find(v => v.id === destination.village)
    if (destination && partner && !atWar(world, home.state, partner.state) && berth(world, destination).includes(ship.at) && home.food >= 16 &&
        partner.food <= 228 && (partner.ore >= 3 || partner.wood >= 5)) {
      const resource = partner.ore >= 3 && home.ore <= 117 ? 'ore' : 'wood'
      const amount = resource === 'ore' ? 3 : 5
      if (partner[resource] >= amount && home[resource] <= 120 - amount) {
        home.food -= 12
        partner.food += 12
        partner[resource] -= amount
        home[resource] += amount
        teach(world, home, 'sea', 3)
        shareKnowledge(world, home, partner)
        record(world, `${villageName(home.id)} обменяло еду на ${resource === 'ore' ? 'руду' : 'древесину'} через порт.`, 'trade', 'sailing', [{ kind: 'village', id: home.id }, { kind: 'village', id: partner.id }], ship.at, { food: 12, resource, amount })
      }
    }
  }
  ship.status = 'RETURNING'
  ship.replan = true
  return true
}

export function stepSailing(world: World) {
  if (world.tick % 2 !== 0) return
  const docks = world.houses.filter(b => b.kind === 'port' && b.level)
  let plansLeft = 1
  let arrivalsLeft = 2
  world.ships = world.ships.filter(ship => {
    const home = world.villages.find(v => v.id === ship.home)
    if (!home) return finish(world, ship, 'LOST', 'Поселение больше не существует.')
    const dock = docks.find(b => b.at === ship.origin && b.village === ship.home)
    if (ship.status === 'LOST') {
      if (world.tick < ship.retryAt) return true
      if (disembark(world, ship, home)) return false
      ship.retryAt = world.tick + 32
      return true
    }
    if (!dock) return cancel(world, ship, home, false, 'Порт отправления разрушен.')
    if (!channel(world, ship.at)) return cancel(world, ship, home, true, 'Корабль оказался на осушённой клетке.')
    if (ship.status === 'PLANNED') { ship.status = 'DEPARTED'; return true }
    if (ship.status === 'DEPARTED') ship.status = 'IN_TRANSIT'
    const next = ship.route.at(-1)
    if (ship.replan || (next !== undefined && !channel(world, next))) {
      ship.replan = true
      if (plansLeft <= 0 || world.tick < ship.retryAt) return true
      plansLeft--
      return planAgain(world, ship, home, dock)
    }
    if (next !== undefined) {
      ship.route.pop()
      ship.at = next
      ship.travelled++
      if (ship.travelled % 24 === 0 && ship.food > 0) ship.food--
    }
    if (ship.route.length || arrivalsLeft <= 0) return true
    if (!endpoints(world, ship, dock).includes(ship.at)) { ship.replan = true; return true }
    arrivalsLeft--
    return arrive(world, ship, home)
  })
  if (world.tick % 8 !== 0 || world.ships.length >= shipLimit || !docks.length || plansLeft <= 0) return
  const idle = docks.filter(d => !world.ships.some(s => s.home === d.village))
  const dock = idle[Math.floor(world.tick / 8) % idle.length]
  const home = dock && world.villages.find(v => v.id === dock.village)
  if (home) launch(world, home, dock)
}

export function rerouteSailing(world: World) {
  for (const ship of world.ships) {
    if (ship.status === 'LOST') continue
    const dock = world.houses.find(b => b.at === ship.origin && b.kind === 'port' && b.level)
    if (!dock || !endpoints(world, ship, dock).includes(ship.route[0] ?? ship.at) ||
        !channel(world, ship.at) || ship.route.some(at => !channel(world, at))) {
      ship.replan = true
      ship.retryAt = 0
      ship.retries = 0
    }
  }
}
