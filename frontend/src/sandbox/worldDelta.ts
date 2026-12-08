import type { Deposit, Settler, World } from './model.ts'

const sections = ['villages', 'houses', 'animals', 'ships', 'voyages', 'campaigns', 'relations',
  'laws', 'fever', 'fire', 'events', 'seaSurvey', 'nextId', 'nextObjectId', 'nextEventId'] as const satisfies readonly (keyof World)[]

export type WorldDelta = {
  fields: Partial<Pick<World, typeof sections[number]>>
  people: World['people']
  motion: Float64Array
  removed: number[]
  deposits: Deposit[]
  removedDeposits: number[]
}

function equal(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((value, i) => equal(value, b[i]))
  const left = a as Record<string, unknown>, right = b as Record<string, unknown>
  const keys = Object.keys(left)
  return keys.length === Object.keys(right).length && keys.every(key => equal(left[key], right[key]))
}

function sameResident(a: Settler, b: Settler) {
  return a.village === b.village && a.job === b.job && a.born === b.born && a.health === b.health &&
    a.profession === b.profession && a.trait === b.trait && a.work === b.work && a.assigned === b.assigned &&
    a.startingAge === b.startingAge && a.partner === b.partner && a.lastChild === b.lastChild &&
    equal(a.parents, b.parents) && equal(a.skills, b.skills) && equal(a.tool, b.tool)
}

type View = { fields: Record<string, unknown>; people: Map<number, Settler> }
export function projectWorld(world: World) {
  const view: View = { fields: {}, people: new Map(world.people.map(person => [person.id, structuredClone(person)])) }
  const previousDeposits = new Map(world.deposits.map(deposit => [deposit.at, { ...deposit }]))
  for (const key of sections) view.fields[key] = structuredClone(world[key])
  return (): WorldDelta => {
    const changed: WorldDelta['people'] = []
    const motion: number[] = []
    const removed: number[] = []
    const present = new Set<number>()
    for (const person of world.people) {
      present.add(person.id)
      const before = view.people.get(person.id)
      if (before && sameResident(person, before) && person.route.length <= before.route.length &&
          person.route.every((tile, index) => tile === before.route[index])) {
        if (person.at !== before.at || person.route.length !== before.route.length) {
          motion.push(person.id, person.at, person.route.length)
          before.at = person.at
          before.route.length = person.route.length
        }
      } else {
        const copy = structuredClone(person)
        view.people.set(person.id, copy)
        changed.push(copy)
      }
    }
    for (const id of view.people.keys()) if (!present.has(id)) { view.people.delete(id); removed.push(id) }
    const fields: Record<string, unknown> = {}
    for (const key of sections) {
      if (!equal(world[key], view.fields[key])) fields[key] = view.fields[key] = structuredClone(world[key])
    }
    const deposits: Deposit[] = []
    const removedDeposits: number[] = []
    const depositTiles = new Set<number>()
    for (const deposit of world.deposits) {
      depositTiles.add(deposit.at)
      const before = previousDeposits.get(deposit.at)
      if (before?.kind === deposit.kind && before.remaining === deposit.remaining && before.revealed === deposit.revealed &&
          before.objectId === deposit.objectId) continue
      const copy = { ...deposit }
      previousDeposits.set(deposit.at, copy)
      deposits.push(copy)
    }
    for (const at of previousDeposits.keys()) {
      if (!depositTiles.has(at)) { previousDeposits.delete(at); removedDeposits.push(at) }
    }
    return { fields, people: changed, motion: Float64Array.from(motion), removed, deposits, removedDeposits }
  }
}

const index = new WeakMap<World, Map<number, Settler>>()
export function applyWorldDelta(world: World, delta: WorldDelta) {
  Object.assign(world, delta.fields)
  if (delta.deposits.length || delta.removedDeposits.length) {
    const deposits = new Map(world.deposits.map(deposit => [deposit.at, deposit]))
    for (const at of delta.removedDeposits) deposits.delete(at)
    for (const deposit of delta.deposits) deposits.set(deposit.at, deposit)
    world.deposits = [...deposits.values()]
  }
  let people = index.get(world)
  if (!people) {
    people = new Map(world.people.map(person => [person.id, person]))
    index.set(world, people)
  }
  for (const id of delta.removed) people.delete(id)
  for (const person of delta.people) people.set(person.id, person)
  if (delta.removed.length || delta.people.length) world.people = [...people.values()]
  for (let i = 0; i < delta.motion.length; i += 3) {
    const person = people.get(delta.motion[i])
    if (person) {
      person.at = delta.motion[i + 1]
      person.route.length = delta.motion[i + 2]
    }
  }
}
