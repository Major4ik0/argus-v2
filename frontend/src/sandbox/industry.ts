import { cultureDefaults, hasExpertise, teach } from './society.ts'
import { land, neighbors, reach, record, separation, shade, size } from './world.ts'
import type { Job, Settler, Village, World } from './world.ts'

export const buildingNames = { house: 'Жильё', farm: 'Ферма', store: 'Склад', workshop: 'Мастерская', mine: 'Шахта', forge: 'Кузница', port: 'Порт' }
export const houseNames = ['Хижина', 'Деревянный дом', 'Каменный дом']
export const professions = {
  auto: 'Автовыбор', wood: 'Лесоруб', food: 'Собиратель', build: 'Строитель',
  scout: 'Разведчик', stone: 'Каменотёс', mine: 'Шахтёр', craft: 'Ремесленник', farm: 'Земледелец',
}
export const traits = { none: 'Без черты', prospector: 'Рудознатец', artisan: 'Умелые руки' }
export const traitEffects = { none: 'Обычные способности', prospector: 'Радиус разведки увеличен с 32 до 46 клеток', artisan: '+25 пунктов к шансу качественного изделия' }
export const toolNames = { pick: 'кирка', axe: 'топор', hoe: 'мотыга' }
export const resourceNames = { stone: 'камень', ore: 'железная руда', gem: 'самоцветы' }
type Resource = keyof typeof resourceNames
export type BuildingKind = keyof typeof buildingNames
export type Profession = keyof typeof professions
export type Trait = keyof typeof traits
export type Tool = { kind: keyof typeof toolNames; material: 'stone' | 'iron'; quality: 'normal' | 'rare'; durability: number }
export type Building = { at: number; village: number; kind: BuildingKind; level: number; work: number; priority: boolean; deposit: number | null }
export type Deposit = { at: number; kind: Resource; remaining: number; revealed: boolean }
export type Skills = { wood: number; food: number; build: number; scout: number; stone: number; mine: number; craft: number; farm: number }

export const settlerDefaults = (born: number) => ({
  born, health: 100, profession: 'auto' as Profession, trait: 'none' as Trait,
  skills: { wood: 0, food: 0, build: 0, scout: 0, stone: 0, mine: 0, craft: 0, farm: 0 },
  tool: null as Tool | null, work: null as number | null, assigned: null as number | null,
})
export const villageDefaults = () => ({ ...cultureDefaults(), stone: 0, ore: 0, gem: 0, tools: [] as Tool[], stonePick: false, crafted: 0 })
export const newBuilding = (at: number, village: number, kind: BuildingKind, work: number, deposit: number | null = null): Building =>
  ({ at, village, kind, work, deposit, level: work ? 0 : 1, priority: false })

export function seedDeposits(terrain: Uint8Array, seed: number) {
  const deposits: Deposit[] = []
  for (let y = 8; y < size - 8; y += 14) {
    for (let x = 8; x < size - 8; x += 14) {
      const px = x + Math.floor(shade(x, y, seed + 5) * 9)
      const py = y + Math.floor(shade(y, x, seed + 1) * 9)
      const at = py * size + px
      if (terrain[at] < 3) continue
      const roll = shade(x, y, seed + 32)
      const kind = roll > .96 ? 'gem' : roll > .51 ? 'ore' : 'stone'
      deposits.push({ at, kind, remaining: kind === 'gem' ? 16 : 52, revealed: false })
    }
  }
  return deposits
}

export const capacity = (b: Building) => b.kind === 'house' && b.level > 0 ? 2 + b.level * 2 : 0
export const improvement = (b: Building) => b.level === 1 ? { wood: 10, stone: 4 } : { wood: 8, stone: 14 }
export const buildingName = (b: Building) => b.kind === 'house' ? houseNames[Math.max(0, b.level - 1)] : buildingNames[b.kind]
export const personName = (p: Settler) => `${['Астра', 'Марен', 'Сив', 'Лина', 'Тар', 'Энна'][p.id % 6]} №${p.id}`
export function toolLabel(t: Tool) {
  return `${t.material === 'iron' ? 'Железо' : 'Камень'} · ${toolNames[t.kind]}${t.quality === 'rare' ? ' · редкость' : ''} · прочность ${t.durability}`
}

export function phase(world: World, v: Village) {
  const buildings = world.houses.filter(b => b.village === v.id)
  const built = (kind: BuildingKind) => buildings.some(b => b.kind === kind && b.level)
  const stage = built('forge') ? 'Ремесленный посёлок' : built('house') ? 'Деревня' : 'Лагерь'
  const active = buildings.find(b => b.work > 0)
  if (active) return `${stage} · ${active.level ? 'Улучшение' : 'Строительство'}: ${buildingName(active)} · осталось ${active.work} ед. работы.`
  if (!built('house')) return `${stage} · первая хижина: нужно ${Math.max(0, 8 - v.wood)} дерева и свободная трава рядом.`
  if (!built('workshop')) return `${stage} · мастерская: нужно ${Math.max(0, 9 - v.wood)} дерева и ${Math.max(0, 6 - v.stone)} камня. Камень ищут на суше у скал и россыпей.`
  if (!v.stonePick) return `${stage} · каменная кирка: нужно ${Math.max(0, 2 - v.wood)} дерева и ${Math.max(0, 3 - v.stone)} камня.`
  if (!built('mine')) {
    const ore = world.deposits.some(d => d.revealed && d.kind === 'ore' && d.remaining && separation(d.at, v.center) <= 32)
    return `${stage} · шахта: ${ore ? `нужно ${Math.max(0, 9 - v.wood)} дерева, ${Math.max(0, 5 - v.stone)} камня и место у руды` : 'разведчик ищет железную руду поблизости'}.`
  }
  if (!built('forge')) return `${stage} · кузница: нужно ${Math.max(0, 10 - v.wood)} дерева, ${Math.max(0, 8 - v.stone)} камня и ${Math.max(0, 4 - v.ore)} руды.`
  return `${stage} · запас руды: ${v.ore} · самоцветы: ${v.gem} · инструменты на складе: ${v.tools.length}.`
}

export function planBuildings(world: World, village: Village, population: number, occupied: Set<number>) {
  if (!population || world.houses.length >= 2048) return
  const local = world.houses.filter(b => b.village === village.id)
  if (local.some(b => b.work)) return
  const has = (kind: BuildingKind) => local.some(b => b.kind === kind && b.level > 0)
  const readyForForge = village.stonePick && has('workshop') && !has('forge') && village.ore >= 4
  const house = local.find(b => b.kind === 'house' && b.level < 3 && (b.level === 1 || has('forge')))
  const upgrade = house && improvement(house)
  if (!readyForForge && house && upgrade && village.wood >= upgrade.wood && village.stone >= upgrade.stone) {
    village.wood -= upgrade.wood
    village.stone -= upgrade.stone
    house.work = house.level === 1 ? 7 : 10
    return
  }
  const place = (kind: BuildingKind, wood: number, stone: number, ore = 0, deposit?: Deposit) => {
    if (village.wood < wood || village.stone < stone || village.ore < ore) return false
    const site = reach(world, village.center, 30, at =>
      (kind === 'port' ? world.terrain[at] >= 2 && world.terrain[at] <= 3 &&
        neighbors(at).some(tile => world.terrain[tile] < 2) : world.terrain[at] === 3) &&
      !occupied.has(at) && separation(at, village.center) > 1 &&
      (!deposit || separation(at, deposit.at) <= 3))
    if (!site) return false
    village.wood -= wood
    village.stone -= stone
    village.ore -= ore
    world.houses.push(newBuilding(site.at, village.id, kind, kind === 'house' ? 5 : 8, deposit?.at))
    occupied.add(site.at)
    return true
  }
  if (!has('house')) { place('house', 8, 0); return }
  if (village.food < population * 3 && !has('farm') && place('farm', 5, 0)) return
  if (!has('workshop') && place('workshop', 9, 6)) return
  if (has('workshop') && !has('port') && population >= 5 && place('port', 10, 4)) return
  if (village.stonePick && has('workshop') && !has('forge') && place('forge', 10, 8, 4)) return
  const activeMines = local.filter(b => b.kind === 'mine' && world.deposits.some(d => d.at === b.deposit && d.remaining))
  if (village.stonePick && has('workshop') && activeMines.length < 3) {
    const candidates = world.deposits.filter(d => world.terrain[d.at] >= 2 && d.revealed && d.kind !== 'stone' && d.remaining > 0 &&
      separation(d.at, village.center) <= 30 && !world.houses.some(b => b.deposit === d.at))
    const needsIron = !activeMines.some(b => world.deposits.some(d => d.at === b.deposit && d.kind === 'ore'))
    const deposit = candidates.find(d => d.kind === (needsIron ? 'ore' : 'gem'))
    if (deposit && place('mine', 9, 5, 0, deposit)) return
  }
  if (readyForForge) return
  if (population >= local.reduce((total, b) => total + capacity(b), 0) && local.filter(b => b.kind === 'house').length < 26 && place('house', 8, 0)) return
  if (!has('store') && (village.wood >= 39 || village.food >= 55 || village.stone >= 28) && place('store', 9, 5)) return
  if (village.food < population * 2 && local.filter(b => b.kind === 'farm').length < 3) place('farm', 5, 0)
}

function plannedTool(v: Village, iron: boolean): Tool['kind'] {
  if (!v.stonePick || (iron && !v.tools.some(t => t.kind === 'pick' && t.material === 'iron'))) return 'pick'
  return (['pick', 'axe', 'hoe'] as const)[v.crafted % 3]
}

function equip(person: Settler, v: Village, kind: Tool['kind']) {
  const iron = v.tools.findIndex(t => t.kind === kind && t.material === 'iron')
  const index = iron >= 0 ? iron : v.tools.findIndex(t => t.kind === kind)
  if (person.tool?.kind === kind && (person.tool.material === 'iron' || iron < 0)) return
  if (index < 0) return
  const next = v.tools.splice(index, 1)[0]
  if (person.tool && v.tools.length < 24) v.tools.push(person.tool)
  person.tool = next
}

export function workBonus(person: Settler, village: Village, tool: Tool['kind']) {
  equip(person, village, tool)
  if (person.tool?.kind !== tool) return 0
  const bonus = person.tool.material === 'iron' ? 2 : 1
  if (--person.tool.durability === 0) person.tool = null
  return bonus
}

export function chooseIndustry(world: World, p: Settler, v: Village, local: Building[], hasForestWork: boolean) {
  const project = local.find(b => b.work && b.priority) ?? local.find(b => b.work)
  const mine = local.find(b => b.kind === 'mine' && b.level &&
    world.deposits.some(d => d.at === b.deposit && d.remaining > 0))
  const forge = local.find(b => b.kind === 'forge' && b.level)
  const workshop = local.find(b => b.kind === 'workshop' && b.level)
  const farm = local.find(b => b.kind === 'farm' && b.level)
  const canCraft = v.tools.length < 8 && v.wood >= 2 &&
    ((forge && v.ore >= 3) || (workshop && v.stone >= 3 && (!v.stonePick || (!mine && v.stone >= 8))))
  const direct = (b: Building | undefined, job: Job) => b && [{ at: b.at, job }]
  const explicit = local.find(b => b.at === p.assigned)
  let targets: { at: number; job: Job }[] | undefined
  if (explicit && !explicit.work && (
    explicit.kind === 'house' || explicit.kind === 'store' || explicit.kind === 'port' ||
    (explicit.kind === 'mine' && !world.deposits.some(d => d.at === explicit.deposit && d.remaining))
  )) p.assigned = null
  if (explicit && p.assigned !== null) targets = direct(explicit, explicit.work ? 'build' :
    explicit.kind === 'mine' ? 'mine' : explicit.kind === 'farm' ? 'farm' :
      explicit.kind === 'workshop' || explicit.kind === 'forge' ? 'craft' : 'build')
  else if (p.assigned !== null) p.assigned = null
  if (!targets) {
    const profession = p.profession
    if (profession === 'wood' || profession === 'food') return
    const allow = (job: Job) => profession === 'auto' || profession === job
    const group = p.id % 4
    if (project && allow('build') && (project.priority || group !== 0 || profession === 'build')) targets = direct(project, 'build')
    else if (canCraft && allow('craft') && (group !== 0 || profession === 'craft') && (!mine || group === 1 || forge || !v.stonePick)) {
      targets = direct(forge && v.ore >= 3 ? forge : workshop, 'craft')
    } else if (mine && allow('mine') && group !== 0) targets = direct(mine, 'mine')
    else if (farm && allow('farm') && v.food < 24 && group === 0) targets = direct(farm, 'farm')
    else if (allow('scout') && (p.trait === 'prospector' || profession === 'scout' || group === 0 || !hasForestWork)) {
      const radius = p.trait === 'prospector' ? 46 : 32
      targets = world.deposits.filter(d => world.terrain[d.at] >= 2 && !d.revealed && separation(v.center, d.at) <= radius)
        .flatMap(d => [d.at, ...neighbors(d.at)].filter(at => land(world, at)).map(at => ({ at, job: 'scout' as const })))
    }
    if (!targets?.length && allow('stone') && v.stone < 28 &&
        (v.wood >= 7 || !hasForestWork || profession === 'stone') && (group === 3 || !hasForestWork || profession === 'stone')) {
      targets = world.deposits.filter(d => world.terrain[d.at] >= 2 && d.kind === 'stone' && d.remaining && separation(v.center, d.at) <= 32)
        .flatMap(d => [d.at, ...neighbors(d.at)].filter(at => land(world, at)).map(at => ({ at, job: 'stone' as const })))
      if (!targets.length) {
        const rock = reach(world, p.at, 32, at => neighbors(at).some(tile => world.terrain[tile] === 5))
        if (rock && separation(v.center, rock.at) <= 36) return { ...rock, job: 'stone' as const }
      }
    }
  }
  if (!targets?.length) return
  const byTile = new Map(targets.map(t => [t.at, t.job]))
  const found = reach(world, p.at, explicit || targets.some(target => target.job === 'build') ? 55 : p.trait === 'prospector' ? 46 : 34, at => byTile.has(at))
  if (!found && explicit) p.assigned = null
  if (found) return { ...found, job: byTile.get(found.at)! }
}

export function performIndustry(world: World, p: Settler, v: Village, local: Building[]) {
  const job = p.job
  const at = p.at
  const b = local.find(building => building.at === at)
  const limit = local.some(building => building.kind === 'store' && building.level) ? 120 : 60
  const nearby = [at, ...neighbors(at)]
  if (job === 'build' && b?.work) {
    b.work = Math.max(0, b.work - (p.skills.build >= 20 ? 2 : 1))
    if (b.work === 0) {
      b.level++
      b.priority = false
      record(world, `${buildingName(b)}: работы завершены (${personName(p)}).`)
    }
  } else if (job === 'scout') {
    const deposit = world.deposits.find(d => world.terrain[d.at] >= 2 && !d.revealed && nearby.includes(d.at))
    if (!deposit) return
    deposit.revealed = true
    if (deposit.kind === 'gem' || shade(deposit.at, p.id, world.seed) > .84) {
      if (v.tools.length < 24) v.tools.push({ kind: 'pick', material: 'stone', quality: 'rare', durability: 54 })
      else v.gem = Math.min(120, v.gem + 1)
      record(world, `${personName(p)} нашёл редкую вещь у залежи (${resourceNames[deposit.kind]}).`)
    } else record(world, `${personName(p)} разведал залежь: ${resourceNames[deposit.kind]}.`)
  } else if (job === 'stone' || (job === 'mine' && b?.kind === 'mine' && b.level)) {
    const deposit = world.deposits.find(d => world.terrain[d.at] >= 2 && d.remaining && (job === 'stone' ? d.kind === 'stone' && nearby.includes(d.at) : d.at === b?.deposit))
    const rock = nearby.some(tile => world.terrain[tile] === 5)
    if (!deposit && (job !== 'stone' || !rock)) return
    const quantity = 2 + Number(hasExpertise(v, 'craft')) + Number(p.skills[job] >= 20) + workBonus(p, v, 'pick')
    const kind = deposit?.kind ?? 'stone'
    const obtained = Math.min(quantity, deposit?.remaining ?? quantity, limit - v[kind])
    if (obtained <= 0) return
    if (deposit) { deposit.remaining -= obtained; deposit.revealed = true }
    v[kind] += obtained
    teach(world, v, 'craft')
  } else if (job === 'farm' && b?.kind === 'farm' && b.level) {
    v.food = Math.min(240, v.food + 4 + (hasExpertise(v, 'land') ? 2 : 0) + Number(p.skills.farm >= 20) + workBonus(p, v, 'hoe'))
    teach(world, v, 'land', 2)
  } else if (job === 'craft' && b?.level && (b.kind === 'forge' || b.kind === 'workshop')) {
    const iron = b.kind === 'forge'
    const material = iron ? 'ore' : 'stone'
    if (v.wood < 2 || v[material] < 3 || v.tools.length >= 8 ||
        (!iron && v.stonePick && (v.stone < 8 || v.ore >= 4))) return
    const kind = plannedTool(v, iron)
    v.wood -= 2
    v[material] -= 3
    v.crafted++
    teach(world, v, 'craft', 3)
    if (kind === 'pick' && !iron) v.stonePick = true
    const rare = shade(p.id, v.crafted, world.seed) < .04 + (hasExpertise(v, 'craft') ? .10 : 0) + Math.min(.25, p.skills.craft / 300) + (p.trait === 'artisan' ? .25 : 0)
    v.tools.push({ kind, material: iron ? 'iron' : 'stone', quality: rare ? 'rare' : 'normal', durability: (iron ? 48 : 24) + (rare ? 30 : 0) })
    if (rare || iron || v.crafted === 1) record(world, `${personName(p)} изготовил инструмент: ${iron ? 'железо' : 'камень'}, ${toolNames[kind]}${rare ? ' · редкость' : ''}.`)
  } else return
  p.skills[job] = Math.min(100, p.skills[job] + 1)
}

export function cleanIndustry(world: World) {
  const buildings = new Map(world.houses.map(b => [b.at, b]))
  for (const p of world.people) {
    if (p.assigned !== null && buildings.get(p.assigned)?.village !== p.village) {
      p.assigned = null
      p.work = null
      p.route = []
    }
    if (p.work !== null && !land(world, p.work)) { p.work = null; p.route = [] }
  }
}

export function updateHealth(v: Village, people: Settler[]) {
  for (const p of people) p.health = Math.min(100, Math.max(1, p.health + (v.food > 0 ? 1 : -2)))
}
