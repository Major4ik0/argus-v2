import { identify } from './entities.ts'
import { spatialGrid } from './spatial.ts'
import { record } from './events.ts'
import { isAdult, shareKnowledge } from './society.ts'
import { land, neighbors, reach, separation, stateName, villageName } from './worldPrimitives.ts'
import type { Campaign, Relation, Stance, Village, World } from './model.ts'

import { campaignLimit } from './model.ts'
import { stances } from './registries.ts'
export { stances } from './registries.ts'
export { campaignLimit } from './model.ts'
export type { Campaign, Relation, Stance } from './model.ts'
export const diplomacyDefaults = () => ({ relations: [] as Relation[], campaigns: [] as Campaign[] })

export function relationBetween(world: World, first: number, second: number) {
  const a = Math.min(first, second), b = Math.max(first, second)
  return world.relations.find(r => r.a === a && r.b === b)
}

export function atWar(world: World, a: number, b: number) {
  return relationBetween(world, a, b)?.stance === 'war'
}

function ensure(world: World, first: number, second: number) {
  const found = relationBetween(world, first, second)
  if (found) return found
  if (world.relations.length >= 2048) return
  const created: Relation = { a: Math.min(first, second), b: Math.max(first, second), stance: 'neutral', trust: 0, until: 0 }
  world.relations.push(created)
  return created
}

export function setStance(world: World, first: number, second: number, stance: Stance, cause: string) {
  if (first === second || !world.villages.some(v => v.state === first) || !world.villages.some(v => v.state === second)) return false
  const pair = ensure(world, first, second)
  if (!pair || pair.stance === stance) return false
  const previous = pair.stance
  pair.stance = stance
  pair.until = stance === 'truce' ? world.tick + 384 : 0
  pair.trust = stance === 'war' ? -60 : stance === 'alliance' ? 65 : 0
  record(world, `${stateName(pair.a)} и ${stateName(pair.b)}: ${stances[stance].toLowerCase()}. ${cause}`,
    stance === 'war' ? 'war_started' : previous === 'war' ? 'war_ended' : 'diplomacy', 'diplomacy',
    [{ kind: 'state', id: pair.a }, { kind: 'state', id: pair.b }], null, { stance, previous, cause })
  cleanDiplomacy(world)
  return true
}

export function cleanDiplomacy(world: World) {
  const states = new Set(world.villages.map(v => v.state))
  world.relations = world.relations.filter(r => states.has(r.a) && states.has(r.b))
  world.campaigns = world.campaigns.filter(c => {
    const home = world.villages.find(v => v.id === c.home)
    const target = world.villages.find(v => v.id === c.target)
    return home && target && atWar(world, home.state, target.state)
  })
}

function withdraw(world: World, campaign: Campaign, reason: string) {
  record(world, `Ополчение ${villageName(campaign.home).toLowerCase()} отступило. ${reason}`, 'diplomacy', 'diplomacy', [{ kind: 'village', id: campaign.home }], campaign.at, { reason })
  return false
}

function advance(world: World, c: Campaign) {
  const origin = world.villages.find(v => v.id === c.home)
  const target = world.villages.find(v => v.id === c.target)
  if (!origin || !target || !atWar(world, origin.state, target.state)) return false
  if (world.tick - c.started > 240) return withdraw(world, c, 'Запасы похода исчерпаны.')
  if (!land(world, c.at)) return withdraw(world, c, 'Путь затоплен.')
  if (c.at !== target.center) {
    const next = c.route.at(-1)
    if (next === undefined || !land(world, next) || c.route[0] !== target.center || !neighbors(c.at, world.size).includes(next)) {
      const replacement = reach(world, c.at, 55, at => at === target.center)
      if (!replacement) return withdraw(world, c, 'Путь к поселению перекрыт.')
      c.route = replacement.route
    }
    const step = c.route.pop()
    if (step !== undefined) c.at = step
    return true
  }
  if (world.tick % 12 !== 0) return true
  c.siege++
  const residents = world.people.filter(p => p.village === target.id && isAdult(world, p)).length
  const developed = world.houses.filter(b => b.village === target.id && b.kind === 'house' && b.level >= 2).length
  c.strength -= 1 + Math.floor(residents / 5) + Math.min(2, developed)
  target.food = Math.max(0, target.food - 2)
  if (c.strength <= 0) {
    setStance(world, origin.state, target.state, 'truce', 'Оборона выдержала осаду.')
    return false
  }
  if (c.siege < 4) return true
  const former = target.state
  target.state = origin.state
  record(world, `${stateName(origin.state)} присоединил поселение №${target.id} после осады.`, 'war_ended', 'diplomacy', [{ kind: 'village', id: target.id }], target.center, { state: target.state, former })
  if (world.villages.some(v => v.state === former)) setStance(world, origin.state, former, 'truce', 'Стороны остановили походы.')
  else cleanDiplomacy(world)
  return false
}

function launch(world: World, a: Village, b: Village) {
  if (world.campaigns.length >= campaignLimit || world.campaigns.some(c =>
    [c.home, c.target].includes(a.id) || [c.home, c.target].includes(b.id))) return
  const peopleA = world.people.filter(p => p.village === a.id && isAdult(world, p)).length
  const peopleB = world.people.filter(p => p.village === b.id && isAdult(world, p)).length
  const [home, target, strength] = a.food + peopleA * 3 >= b.food + peopleB * 3 ? [a, b, peopleA] : [b, a, peopleB]
  if (strength < 4 || home.food < 12) return
  const path = reach(world, home.center, 55, at => at === target.center)
  if (!path) return
  home.food -= 10
  world.campaigns.push(identify(world, { home: home.id, target: target.id, at: home.center, route: path.route,
    strength: Math.min(24, strength + 4), siege: 0, started: world.tick }))
  record(world, `Ополчение ${villageName(home.id).toLowerCase()} выступило к поселению №${target.id}.`, 'war_started', 'diplomacy', [{ kind: 'village', id: home.id }, { kind: 'village', id: target.id }], home.center, { action: 'campaign' })
}

export function stepDiplomacy(world: World) {
  if (world.tick % 2 !== 0) return
  for (const campaign of [...world.campaigns]) {
    if (world.campaigns.includes(campaign) && !advance(world, campaign)) {
      world.campaigns = world.campaigns.filter(item => item !== campaign)
    }
  }
  if (world.tick % 48 !== 0) return
  for (const pair of world.relations) {
    if (pair.stance === 'truce' && world.tick >= pair.until) {
      pair.stance = 'neutral'
      pair.until = 0
      record(world, `Перемирие завершено: ${stateName(pair.a)} и ${stateName(pair.b)}.`, 'diplomacy', 'diplomacy', [{ kind: 'state', id: pair.a }, { kind: 'state', id: pair.b }], null, { stance: 'neutral' })
    }
  }
  const towns = world.villages
  const near = spatialGrid(towns, v => v.center, world.size)
  for (let index = 0, searchesLeft = 4; index < towns.length && searchesLeft; index++) {
    const a = towns[(Math.floor(world.tick / 48) + index) % towns.length]
    for (const b of near.within(a.center, 48)) {
      if (b.state === a.state || separation(a.center, b.center, world.size) > 48 || !searchesLeft) continue
      searchesLeft--
      if (!reach(world, a.center, 55, at => at === b.center)) continue
      const pair = ensure(world, a.state, b.state)
      if (!pair) return
      if (pair.stance === 'war') { launch(world, a, b); return }
      const rich = a.food >= b.food ? a : b
      const poor = rich === a ? b : a
      if (rich.food >= 22 && poor.food <= 15 && poor.wood >= 3 && rich.wood <= 117) {
        rich.food -= 6
        poor.food += 6
        rich.wood += 3
        poor.wood -= 3
        shareKnowledge(world, rich, poor)
        pair.trust = Math.min(100, pair.trust + 22)
        record(world, `${stateName(rich.state)} и ${stateName(poor.state)} обменяли еду на древесину.`, 'trade', 'diplomacy', [{ kind: 'village', id: rich.id }, { kind: 'village', id: poor.id }], rich.center, { food: 6, wood: 3 })
      } else if (pair.stance === 'alliance' && rich.food >= 30 && poor.food < 12) {
        rich.food -= 6
        poor.food += 6
        record(world, `${stateName(rich.state)} отправил союзникам продовольствие.`, 'trade', 'diplomacy', [{ kind: 'village', id: rich.id }, { kind: 'village', id: poor.id }], rich.center, { food: 6 })
      } else if (pair.stance === 'neutral' && separation(a.center, b.center, world.size) <= 38) {
        pair.trust = Math.max(-100, pair.trust - 18)
      }
      if (pair.stance === 'neutral' && pair.trust >= 60) setStance(world, pair.a, pair.b, 'alliance', 'Совместная торговля укрепила доверие.')
      if (pair.stance === 'neutral' && pair.trust <= -54) setStance(world, pair.a, pair.b, 'war', 'Обострился спор о границе.')
      return
    }
  }
}
