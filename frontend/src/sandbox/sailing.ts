import { hasExpertise, inheritedCulture, isAdult, shareKnowledge, teach } from './society.ts'
import { atWar } from './diplomacy.ts'
import { cells, land, neighbors, reach, record, separation, villageName } from './world.ts'
import type { Village, World } from './world.ts'
import { villageDefaults } from './industry.ts'
import type { Building } from './industry.ts'

export const missionNames = { fish: 'Рыболовное судно', trade: 'Торговый баркас', colony: 'Судно переселенцев' }
export type Vessel = {
  kind: keyof typeof missionNames
  home: number
  destination: number
  at: number
  route: number[]
  returning: boolean
  passengers: number[]
}

const channel = (world: World, at: number) => world.terrain[at] < 2
export const shipLimit = 24
const routeLimit = 192

export function berth(world: World, dock: Building) {
  return neighbors(dock.at).filter(at => channel(world, at))
}

const queue = new Int32Array(24_000)
const depth = new Uint16Array(queue.length)
let parent: Int32Array
let reached: Uint32Array
let search = 0

function waterRoute(world: World, start: number[], goal: (at: number, distance: number) => boolean) {
  parent ??= new Int32Array(cells)
  reached ??= new Uint32Array(cells)
  search = (search + 1) >>> 0
  if (!search) { reached.fill(0); search = 1 }
  let tail = 0
  for (const at of start) {
    reached[at] = search
    parent[at] = -1
    queue[tail] = at
    depth[tail++] = 0
  }
  for (let head = 0; head < tail; head++) {
    const at = queue[head]
    if (goal(at, depth[head])) {
      const route: number[] = []
      let step = at
      for (; parent[step] >= 0; step = parent[step]) route.push(step)
      return { from: step, route }
    }
    if (depth[head] >= routeLimit) continue
    for (const next of neighbors(at)) {
      if (tail === queue.length || reached[next] === search || !channel(world, next)) continue
      reached[next] = search
      parent[next] = at
      queue[tail] = next
      depth[tail++] = depth[head] + 1
    }
  }
}

function homeIsland(world: World, home: number) {
  const visited = new Uint8Array(cells)
  const island = new Int32Array(cells)
  let tail = 1
  island[0] = home
  visited[home] = 1
  for (let head = 0; head < tail; head++) {
    for (const next of neighbors(island[head])) {
      if (visited[next] || !land(world, next)) continue
      visited[next] = 1
      island[tail++] = next
    }
  }
  return visited
}

function launch(world: World, home: Village, dock: Building) {
  const start = berth(world, dock)
  if (!start.length || world.ships.some(s => s.home === home.id)) return
  const residents = world.people.filter(p => p.village === home.id && isAdult(world, p) && !world.fever[p.id])
  if (home.food >= 26 && home.wood >= 8 && residents.length >= 8 &&
      world.villages.length + world.ships.filter(s => s.kind === 'colony').length < 24) {
    const island = homeIsland(world, dock.at)
    let landing = -1
    const trip = waterRoute(world, start, (at, distance) => {
      if (distance < 8) return false
      landing = neighbors(at).find(shore => land(world, shore) && !island[shore] &&
        world.villages.every(v => separation(v.center, shore) > 25) &&
        world.ships.every(s => s.kind !== 'colony' || separation(s.destination, shore) > 25) &&
        neighbors(shore).some(tile => world.terrain[tile] === 3 || world.terrain[tile] === 4)) ?? -1
      return landing >= 0
    })
    if (trip) {
      const passengers = residents.filter(p => p.assigned === null &&
        reach(world, p.at, 34, at => at === dock.at)).slice(0, 3)
      if (passengers.length >= 2) {
        home.food -= 16
        home.wood -= 8
        for (const p of passengers) {
          p.at = dock.at
          p.route = []
          p.work = null
        }
        world.ships.push({ kind: 'colony', home: home.id, destination: landing, at: trip.from,
          route: trip.route, returning: false, passengers: passengers.map(p => p.id) })
        record(world, `Из ${villageName(home.id).toLowerCase()} вышло судно переселенцев.`)
        return
      }
    }
  }

  if (home.food >= 24) {
    const destinations = new Map<number, number>()
    for (const candidate of world.houses) {
      if (candidate.kind !== 'port' || !candidate.level || candidate.village === home.id ||
          separation(candidate.at, dock.at) > 165) continue
      const partner = world.villages.find(v => v.id === candidate.village)
      if (!partner || atWar(world, home.state, partner.state) || partner.food >= home.food - 8 || (partner.wood < 5 && partner.ore < 3)) continue
      for (const water of berth(world, candidate)) destinations.set(water, candidate.at)
    }
    const trip = destinations.size && waterRoute(world, start, at => destinations.has(at))
    if (trip) {
      const destination = destinations.get(trip.route[0] ?? trip.from)!
      world.ships.push({ kind: 'trade', home: home.id, destination, at: trip.from,
        route: trip.route, returning: false, passengers: [] })
      return
    }
  }
  if (home.food < 76) {
    const trip = waterRoute(world, start, (at, distance) => distance >= 4 &&
      (world.terrain[at] === 0 || distance >= 8))
    if (trip) world.ships.push({ kind: 'fish', home: home.id, destination: trip.route[0], at: trip.from,
      route: trip.route, returning: false, passengers: [] })
  }
}

export function portLabel(world: World, dock: Building) {
  const ship = world.ships.find(s => s.home === dock.village)
  return ` · ${ship ? `${missionNames[ship.kind]}, ${ship.returning ? 'возвращается' : 'в пути'}` :
    berth(world, dock).length ? 'маршрут выбирается автоматически' : 'выход к морю перекрыт'}`
}

function arrive(world: World, ship: Vessel, home: Village, dock: Building) {
  if (ship.returning) {
    if (ship.kind === 'fish') {
      home.food = Math.min(240, home.food + 14 + (hasExpertise(home, 'sea') ? 5 : 0))
      teach(world, home, 'sea', 3)
      record(world, `${villageName(home.id)} получило рыбу с промысла.`)
    }
    return false
  }
  if (ship.kind === 'colony') {
    const passengers = world.people.filter(p => ship.passengers.includes(p.id))
    const landing = ship.destination
    if (!land(world, landing) || !neighbors(landing).includes(ship.at) || !passengers.length ||
        world.villages.some(v => separation(v.center, landing) <= 25)) return false
    const id = world.nextId++
    world.villages.push({ ...villageDefaults(), culture: inheritedCulture(home), id, state: home.state, center: landing, food: 16, wood: 8 })
    for (const p of passengers) {
      p.village = id
      p.at = landing
      p.route = []
      p.work = null
      p.assigned = null
    }
    record(world, `${villageName(id)} основано переселенцами на другом острове.`)
    return false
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
        record(world, `${villageName(home.id)} обменяло еду на ${resource === 'ore' ? 'руду' : 'древесину'} через порт.`)
      }
    }
  }
  const ends = new Set(berth(world, dock))
  const back = waterRoute(world, [ship.at], at => ends.has(at))
  if (!back || !back.route.length) return false
  ship.returning = true
  ship.route = back.route
  return true
}

export function stepSailing(world: World) {
  if (world.tick % 2 !== 0) return
  const docks = world.houses.filter(b => b.kind === 'port' && b.level)
  let arrivalsLeft = 2
  world.ships = world.ships.filter(ship => {
    const home = world.villages.find(v => v.id === ship.home)
    const dock = docks.find(b => b.village === ship.home)
    const next = ship.route.at(-1)
    if (!home || !dock || !channel(world, ship.at) || (next !== undefined && !channel(world, next))) {
      record(world, `Плавание прекращено: морской путь или порт недоступен.`)
      return false
    }
    if (next !== undefined) {
      ship.route.pop()
      ship.at = next
    }
    if (ship.route.length || arrivalsLeft <= 0) return true
    arrivalsLeft--
    return arrive(world, ship, home, dock)
  })
  if (world.tick % 8 !== 0 || world.ships.length >= shipLimit || !docks.length) return
  const idle = docks.filter(d => !world.ships.some(s => s.home === d.village))
  const dock = idle[Math.floor(world.tick / 8) % idle.length]
  const home = dock && world.villages.find(v => v.id === dock.village)
  if (home) launch(world, home, dock)
}

export function rerouteSailing(world: World) {
  const before = world.ships.length
  world.ships = world.ships.filter(ship => world.houses.some(b => b.kind === 'port' && b.level && b.village === ship.home) &&
    channel(world, ship.at) && ship.route.every(at => channel(world, at)))
  if (before !== world.ships.length) record(world, 'Часть судов прекратила плавание: морской путь изменился.')
}
