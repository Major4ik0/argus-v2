import { record } from './events.ts'
import { shade, villageName } from './worldPrimitives.ts'
import type { Culture, Settler, Tradition, Village, World } from './model.ts'

export const ticksPerDay = 12
export const daysPerYear = 60
export const ticksPerYear = ticksPerDay * daysPerYear
const adultAge = 12
export const familyDefaults = (founder = true) => ({
  startingAge: founder ? 18 : 0,
  parents: [] as number[],
  partner: null as number | null,
  lastChild: null as number | null,
})

import { traditions } from './registries.ts'
export { traditions } from './registries.ts'
export type { Culture, Tradition } from './model.ts'
export const traditionEffects = {
  land: '+2 еды за работу на ферме',
  craft: '+1 камень или руда за цикл добычи · выше шанс редких инструментов',
  sea: '+5 еды за рыболовный рейс',
}
export const cultureDefaults = () => ({ culture: null as Culture | null })
export const ageOf = (world: World, person: Settler) =>
  person.startingAge + Math.floor((world.tick - person.born) / ticksPerYear)
export const isAdult = (world: World, person: Settler) => ageOf(world, person) >= adultAge

export function chooseTradition(world: World, village: Village, kind: Tradition) {
  if (village.culture?.kind === kind) return false
  village.culture = { kind, knowledge: 0 }
  record(world, `${villageName(village.id)} выбрало традицию «${traditions[kind]}».`, 'tradition', 'society', [{ kind: 'village', id: village.id }], village.center, { kind })
  return true
}

export function inheritedCulture(village: Village) {
  return village.culture ? { ...village.culture, knowledge: Math.floor(village.culture.knowledge / 2) } : null
}

export function teach(world: World, village: Village, kind: Tradition, amount = 1) {
  if (!village.culture || village.culture.kind !== kind || village.culture.knowledge >= 100) return
  const previous = village.culture.knowledge
  village.culture.knowledge = Math.min(100, previous + amount)
  if (previous < 24 && village.culture.knowledge >= 24) {
    record(world, `${villageName(village.id)} освоило традицию «${traditions[kind]}».`, 'tradition', 'society', [{ kind: 'village', id: village.id }], village.center, { kind })
  }
}

export function hasExpertise(village: Village, kind: Tradition) {
  return village.culture?.kind === kind && village.culture.knowledge >= 24
}

export function shareKnowledge(world: World, a: Village, b: Village) {
  if (a.culture?.kind !== b.culture?.kind || !a.culture || !b.culture) return
  const [mentor, learner] = a.culture.knowledge >= b.culture.knowledge ? [a, b] : [b, a]
  const gap = mentor.culture!.knowledge - learner.culture!.knowledge
  if (gap >= 4) teach(world, learner, mentor.culture!.kind, Math.min(4, gap))
}

export function evolveCulture(world: World, village: Village) {
  if (village.culture) return
  const built = world.houses.filter(b => b.village === village.id && b.level)
  if (built.some(b => b.kind === 'port')) chooseTradition(world, village, 'sea')
  else if (built.some(b => b.kind === 'workshop') && (village.crafted >= 3 || village.stone >= 14)) chooseTradition(world, village, 'craft')
  else if (built.filter(b => b.kind === 'farm').length >= 2) chooseTradition(world, village, 'land')
}

export function findParents(world: World, residents: Settler[], embarked: Set<number>) {
  const available = residents.filter(p => isAdult(world, p) && ageOf(world, p) < 52 &&
    p.health >= 50 && !embarked.has(p.id) && !(world.fever[p.id] > 0) &&
    (p.lastChild === null || world.tick - p.lastChild >= 192))
  const living = new Set(residents.map(p => p.id))
  for (const a of available) {
    const b = available.find(p => p.id === a.partner) ??
      available.find(p => p.id !== a.id && (!p.partner || !living.has(p.partner)) &&
        !a.parents.includes(p.id) && !p.parents.includes(a.id) && !a.parents.some(id => p.parents.includes(id)))
    if (b && (!a.partner || !living.has(a.partner) || a.partner === b.id)) return [a, b] as const
  }
}

export function inheritTrait(world: World, parents: readonly Settler[]) {
  const roll = shade(world.nextId, parents[0].id, world.seed)
  if (roll < .42) return parents[0].trait
  if (roll < .84) return parents[1].trait
  return 'none'
}

export function agePopulation(world: World, embarked: Set<number>) {
  const deceased = new Set<number>()
  for (const p of world.people) {
    const lifespan = 64 + Math.floor(shade(p.id, p.born, world.seed) * 23)
    if (ageOf(world, p) < lifespan || embarked.has(p.id)) continue
    deceased.add(p.id)
    const home = world.villages.find(v => v.id === p.village)
    if (p.tool && home && home.tools.length < 24) home.tools.push(p.tool)
    record(world, `Житель №${p.id} умер от старости в возрасте ${ageOf(world, p)} лет.`, 'death', 'society', [{ kind: 'person', id: p.id }], p.at, { age: ageOf(world, p) })
  }
  if (deceased.size) world.people = world.people.filter(p => !deceased.has(p.id))
  return deceased.size > 0
}
