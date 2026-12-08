import { flowTarget } from './generation.ts'
import { layerKeys, legacyLandscape, mapKinds, mapSizes, validSettings } from './landscape.ts'
import type { Landscape } from './landscape.ts'
import { assignObjectIds, objectSequence, validObjectIds } from './entities.ts'
import { migrateHistory, recentHistoryLimit } from './events.ts'
import { animalLimit, buildingLimit, villageLimit } from './model.ts'
import { buildingDefinitions, eventTypes, resources, deposits as depositRules, surfaceAt } from './registries.ts'
import type { GameEvent } from './model.ts'
import { cultureDefaults, familyDefaults, traditions } from './society.ts'
import { campaignLimit, diplomacyDefaults, stances } from './diplomacy.ts'
import { missionNames, shipLimit, surveyDefaults, voyageStates } from './sailing.ts'
import { ecologyDefaults, fauna, populateFauna } from './ecology.ts'
import { land, neighbors, populationLimit, reach } from './world.ts'
import type { World } from './world.ts'

import { buildingNames, newBuilding, professions, resourceNames, seedDeposits, settlerDefaults, toolNames, traits, villageDefaults } from './industry.ts'
import type { Tool } from './industry.ts'

export const saveVersion = 11

export function snapshot(world: World) {
  const copy = structuredClone(world)
  assignObjectIds(copy)
  return { ...copy, version: saveVersion }
}

function pack(bytes: Uint8Array) {
  let binary = ''
  for (let from = 0; from < bytes.length; from += 8192) {
    binary += String.fromCharCode(...bytes.subarray(from, from + 8192))
  }
  return btoa(binary)
}

function unpack(text: string, count: number) {
  if (!mapSizes.some(width => width * width === count) || text.length !== Math.ceil(count / 3) * 4) {
    throw new Error('Неверная длина слоя')
  }
  const binary = atob(text)
  if (binary.length !== count) throw new Error('Неверная длина слоя')
  const bytes = new Uint8Array(count)
  for (let index = 0; index < count; index++) bytes[index] = binary.charCodeAt(index)
  return bytes
}

export function portableWorld(world: World) {
  return { ...world, version: saveVersion, terrain: pack(world.terrain),
    layers: Object.fromEntries(layerKeys.map(key => [key, pack(world.layers[key])])) }
}

function readLayers(value: unknown, count: number) {
  if (!value || typeof value !== 'object') throw new Error('Нет слоёв ландшафта')
  const layers = value as Record<string, unknown>
  return Object.fromEntries(layerKeys.map(key => {
    const layer = layers[key]
    if (typeof layer === 'string') return [key, unpack(layer, count)]
    if (!(layer instanceof Uint8Array) || layer.length !== count) throw new Error('Неверный слой ландшафта')
    return [key, layer.slice()]
  })) as Landscape
}

export function readWorld(input: unknown): World {
  if (!input || typeof input !== 'object') throw new Error('Ожидался файл мира')
  const legacy = input as World & { version: number }
  const old = legacy.version === 1 || legacy.version === 2
  const needsEcology = old || legacy.version === 3
  const needsFleet = needsEcology || legacy.version === 4
  const fleet = needsFleet ? { ships: [] } : {}
  const needsDiplomacy = needsFleet || legacy.version === 5
  const diplomacy = needsDiplomacy ? diplomacyDefaults() : {}
  const needsSociety = needsDiplomacy || legacy.version === 6
  const needsVoyages = needsSociety || legacy.version === 7
  const needsHistory = needsVoyages || legacy.version === 8
  const data = legacy.version === 1 ? {
    ...legacy, kind: 'archipelago' as const, events: [], fire: [],
  } : legacy
  const integer = (value: number, min: number, max: number) =>
    Number.isSafeInteger(value) && value >= min && value <= max
  const size = legacy.version >= 11 ? legacy.size : 512
  const cells = size * size
  const point = (at: number) => integer(at, 0, cells - 1)
  const packedTerrain = typeof data.terrain === 'string' && data.version === saveVersion ? unpack(data.terrain, cells) : data.terrain
  if (!mapSizes.some(width => width === size) || (!needsHistory && data.version !== 9 && data.version !== 10 && data.version !== saveVersion) || !integer(data.seed, 0, 999999) ||
      !integer(data.tick, 0, Number.MAX_SAFE_INTEGER - 1) ||
      !integer(data.nextId, 1, Number.MAX_SAFE_INTEGER - populationLimit) ||
      !(packedTerrain instanceof Uint8Array || Array.isArray(packedTerrain)) ||
      packedTerrain.length !== cells || !packedTerrain.every(value => integer(value, 0, data.version < 11 ? 5 : 12)) ||
      !Array.isArray(data.villages) || data.villages.length > villageLimit ||
      !Array.isArray(data.people) || data.people.length > populationLimit ||
      !Array.isArray(data.houses) || data.houses.length > buildingLimit) throw new Error('Неверный формат мира')

  if (!Object.hasOwn(mapKinds, data.kind) ||
      !Array.isArray(data.fire) || data.fire.length > 512 || !data.fire.every(point) ||
      !Array.isArray(data.events) || data.events.length > 20 ||
      !data.events.every(line => typeof line === 'string' && line.length <= 240)) throw new Error('Неверные данные мира')
  const terrain = packedTerrain instanceof Uint8Array ? packedTerrain.slice() : Uint8Array.from(packedTerrain)
  const generation = data.version < 11 ? null : data.generation
  if (generation === null ? size !== 512 : (!validSettings(generation) || generation.size !== size)) throw new Error('Неверные настройки генерации')
  const layers = data.version < 11 ? legacyLandscape(terrain, size, data.seed) : readLayers(data.layers, cells)
  if (data.version === saveVersion) for (let at = 0; at < cells; at++) {
    if (layers.biome[at] > 15 || layers.water[at] > 5 || layers.flow[at] > 4 ||
      (generation && (layers.water[at] > 0) !== (surfaceAt(terrain[at]).navigable || terrain[at] === 11))) {
      throw new Error('Неверные слои клетки')
    }
    if (generation && layers.flow[at]) {
      const next = flowTarget(at, layers.flow[at], size)
      if (!neighbors(at, size).includes(next) || !layers.water[at] || !layers.water[next] ||
          layers.height[next] >= layers.height[at]) throw new Error('Неверное течение реки')
    }
  }
  const savedFarms = new Map<number, number>()
  const ecology = needsEcology ? ecologyDefaults() : {}
  const world = old ? {
    ...data, ...ecology, ...fleet, ...diplomacy, version: saveVersion, terrain, size, generation, layers, deposits: seedDeposits(terrain, data.seed),
    houses: data.houses.map(b => b && newBuilding(b.at, b.village, 'house', 0)),
    people: data.people.map(p => p && ({ ...p, ...settlerDefaults(0) })),
    villages: data.villages.map(v => {
      if (!v) return v
      const farms = (v as typeof v & { farms?: number }).farms ?? 0
      if (!integer(farms, 0, populationLimit)) throw new Error('Неверные данные ферм')
      savedFarms.set(v.id, farms)
      const { farms: _farms, ...settlement } = v as typeof v & { farms?: number }
      return { ...settlement, ...villageDefaults(), state: legacy.version === 1 ? v.id : v.state }
    }),
  } : { ...data, ...ecology, ...fleet, ...diplomacy, version: saveVersion, terrain, size, generation, layers }
  if (needsSociety) {
    world.people = world.people.map(p => p && ({ ...p, ...familyDefaults() }))
    world.villages = world.villages.map(v => v && ({ ...v, ...cultureDefaults() }))
  }
  if (needsVoyages) {
    world.voyages = []
    world.seaSurvey = surveyDefaults()
    if (Array.isArray(world.ships)) world.ships = world.ships.map(ship => {
      if (!ship) return ship
      const { returning, ...original } = ship as typeof ship & { returning: boolean }
      if (typeof returning !== 'boolean') throw new Error('Неверные данные прежнего рейса')
      return { ...original, status: returning ? 'RETURNING' as const : 'IN_TRANSIT' as const,
        origin: world.houses.find(b => b && b.kind === 'port' && b.level && b.village === ship.home)?.at ?? -1,
        food: ship.kind === 'colony' ? 16 : 0, wood: ship.kind === 'colony' ? 8 : 0, travelled: 0,
        replan: false, retries: 0, retryAt: 0, reason: '' }
    })
  }
  const afloat = new Set<number>()
  const afloatHomes = new Set<number>()
  if (Array.isArray(world.ships)) for (const ship of world.ships) {
    if (!ship || !Array.isArray(ship.passengers) || !ship.passengers.length) continue
    for (const passenger of ship.passengers) afloat.add(passenger)
    afloatHomes.add(ship.home)
  }
  const isTool = (tool: Tool) => tool && Object.hasOwn(toolNames, tool.kind) &&
    ['stone', 'iron'].includes(tool.material) && ['normal', 'rare'].includes(tool.quality) &&
    integer(tool.durability, 1, 100)

  const depositsByTile = new Set<number>()
  if (!Array.isArray(world.deposits) || world.deposits.length > (data.version < 11 ? 1500 : 10000)) throw new Error('Неверные залежи')
  for (const d of world.deposits) {
    if (!d || !point(d.at) || depositsByTile.has(d.at) || !Object.hasOwn(resourceNames, d.kind) ||
        !integer(d.remaining, 0, (data.version < 11 || !generation ? 60 : depositRules[d.kind].stock)) || typeof d.revealed !== 'boolean') throw new Error('Неверная залежь')
    depositsByTile.add(d.at)
  }
  const ids = new Set<number>()
  const villages = new Set<number>()
  const houseTiles = new Set<number>()
  const addId = (id: number) => {
    if (!integer(id, 1, world.nextId - 1) || ids.has(id)) throw new Error('Повторяющийся или неверный ID')
    ids.add(id)
  }
  for (const v of world.villages) {
    if (!v || !point(v.center) || (!land(world, v.center) && !afloatHomes.has(v.id)) || !integer(v.food, 0, resources.food.limit) ||
        !integer(v.wood, 0, resources.wood.limit)) throw new Error('Повреждены данные поселения')
    if (!integer(v.state, 1, world.nextId - 1) || ![v.stone, v.ore, v.gem].every(value => integer(value, 0, 120)) ||
        typeof v.stonePick !== 'boolean' || !integer(v.crafted, 0, Number.MAX_SAFE_INTEGER - 1) ||
        !Array.isArray(v.tools) || v.tools.length > 24 || !v.tools.every(isTool)) throw new Error('Неверные данные государства')
    if (v.culture !== null && (!v.culture || !Object.hasOwn(traditions, v.culture.kind) ||
        !integer(v.culture.knowledge, 0, 100))) throw new Error('Неверные данные традиции')
    addId(v.id)
    villages.add(v.id)
  }
  for (const p of world.people) {
    if (!p || !point(p.at) || (!land(world, p.at) && !afloat.has(p.id)) || !villages.has(p.village) ||
        (p.job as string) === 'auto' || !Object.hasOwn(professions, p.job) || !Array.isArray(p.route) ||
        p.route.length > 55) throw new Error('Повреждены данные жителя')
    const defaults = settlerDefaults(0)
    if (!integer(p.born, 0, world.tick) || !integer(p.health, 1, 100) ||
        !Object.hasOwn(professions, p.profession) || !Object.hasOwn(traits, p.trait) ||
        !p.skills || !(Object.keys(defaults.skills) as (keyof typeof defaults.skills)[]).every(k => integer(p.skills[k], 0, 100)) ||
        (p.tool !== null && !isTool(p.tool)) || (p.work !== null && !point(p.work)) ||
        (p.assigned !== null && !point(p.assigned))) throw new Error('Неверные характеристики жителя')
    if (p.work !== null && (p.route[0] ?? p.at) !== p.work) throw new Error('Неверное место работы')
    if (!integer(p.startingAge, 0, 18) || !Array.isArray(p.parents) || ![0, 2].includes(p.parents.length) ||
        !p.parents.every(id => integer(id, 1, p.id - 1)) || new Set(p.parents).size !== p.parents.length ||
        (p.partner !== null && (!integer(p.partner, 1, world.nextId - 1) || p.partner === p.id)) ||
        (p.lastChild !== null && !integer(p.lastChild, p.born, world.tick))) throw new Error('Неверные данные семьи')
    addId(p.id)
    let at = p.at
    for (let i = p.route.length - 1; i >= 0; i--) {
      const next = p.route[i]
      if (!point(next) || !neighbors(at, size).includes(next)) throw new Error('Неверный маршрут жителя')
      at = next
    }
  }
  for (const h of world.houses) {
    if (!h || !point(h.at) || !land(world, h.at) || !villages.has(h.village) ||
        houseTiles.has(h.at) || !Object.hasOwn(buildingNames, h.kind) ||
        !integer(h.level, 0, buildingDefinitions[h.kind].maxLevel) || !integer(h.work, 0, 10) ||
        (!h.level && !h.work) || typeof h.priority !== 'boolean' ||
        (h.kind === 'mine' ? !depositsByTile.has(h.deposit!) : h.deposit !== null)) throw new Error('Повреждены данные построек')
    houseTiles.add(h.at)
  }
  const populated = new Set([...world.people, ...world.houses].map(item => item.village))
  if (world.villages.some(v => !populated.has(v.id))) throw new Error('Пустое поселение в файле')
  if (old) for (const v of world.villages) {
    for (let i = 0; i < (savedFarms.get(v.id) ?? 0) && world.houses.length < buildingLimit; i++) {
      const site = reach(world, v.center, 12, at => world.terrain[at] === 3 && !houseTiles.has(at))
      if (!site) break
      world.houses.push(newBuilding(site.at, v.id, 'farm', 0))
      houseTiles.add(site.at)
    }
  }
  if (needsHistory) {
    world.history = migrateHistory(world.events, world.tick)
    world.nextEventId = world.history.length + 1
    world.nextObjectId = 1
  }
  if (needsEcology) populateFauna(world)
  if (!Array.isArray(world.animals) || world.animals.length > animalLimit ||
      !world.animals.every(a => a && point(a.at) && land(world, a.at) && Object.hasOwn(fauna, a.kind) &&
        integer(a.energy, 1, 20)) || !world.laws || typeof world.laws.regrowth !== 'boolean' ||
      typeof world.laws.weather !== 'boolean' || !world.fever || typeof world.fever !== 'object' ||
      Array.isArray(world.fever)) throw new Error('Неверные данные экосистемы')
  const residents = new Set(world.people.map(p => p.id))
  for (const [id, remaining] of Object.entries(world.fever)) {
    if (!residents.has(Number(id)) || String(Number(id)) !== id ||
        !integer(remaining, -96, 96) || remaining === 0) throw new Error('Неверные данные здоровья')
  }
  if (!Array.isArray(world.ships) || world.ships.length > shipLimit) throw new Error('Неверные данные флота')
  const embarked = new Set<number>()
  const homes = new Set<number>()
  const peopleById = new Map(world.people.map(p => [p.id, p]))
  for (const ship of world.ships) {
    if (!ship || !Object.hasOwn(missionNames, ship.kind) || !point(ship.at) || !point(ship.origin) ||
        !point(ship.destination) || !villages.has(ship.home) || homes.has(ship.home) ||
        !voyageStates.includes(ship.status) || ship.status === 'COMPLETED' || ship.status === 'CANCELLED' ||
        !integer(ship.food, 0, 16) || !integer(ship.wood, 0, 8) || !integer(ship.travelled, 0, 100000) ||
        !integer(ship.retries, 0, 2) || !integer(ship.retryAt, 0, Number.MAX_SAFE_INTEGER) ||
        typeof ship.replan !== 'boolean' || typeof ship.reason !== 'string' || ship.reason.length > 200 ||
        !Array.isArray(ship.route) || ship.route.length > 192 ||
        !Array.isArray(ship.passengers) || ship.passengers.length > 3 ||
        (ship.kind === 'colony' ? !ship.passengers.length : ship.passengers.length > 0 || ship.food > 0 || ship.wood > 0)) {
      throw new Error('Неверные данные судна')
    }
    homes.add(ship.home)
    let at = ship.at
    for (let i = ship.route.length - 1; i >= 0; i--) {
      const next = ship.route[i]
      if (!point(next) || !neighbors(at, size).includes(next)) throw new Error('Неверный морской маршрут')
      at = next
    }
    for (const id of ship.passengers) {
      if (embarked.has(id) || peopleById.get(id)?.village !== ship.home) throw new Error('Неверные пассажиры')
      embarked.add(id)
    }
  }
  const survey = world.seaSurvey
  if (!survey || !Array.isArray(survey.completed) || survey.completed.length > 512 ||
      !survey.completed.every(at => point(at) && land(world, at)) ||
      new Set(survey.completed).size !== survey.completed.length || !integer(survey.processed, 0, cells) ||
      (survey.origin === null ? survey.processed !== 0 :
        !point(survey.origin) || !land(world, survey.origin) || survey.completed.includes(survey.origin))) {
    throw new Error('Неверные данные морской разведки')
  }
  if (!Array.isArray(world.voyages) || world.voyages.length > 20 || world.voyages.some(entry =>
    !entry || !integer(entry.tick, 0, world.tick) || !integer(entry.home, 1, world.nextId - 1) ||
    !point(entry.origin) || !point(entry.destination) || !Object.hasOwn(missionNames, entry.kind) ||
    !['COMPLETED', 'CANCELLED', 'LOST'].includes(entry.status) ||
    typeof entry.reason !== 'string' || entry.reason.length > 200)) throw new Error('Неверный журнал рейсов')
  if (!Array.isArray(world.relations) || world.relations.length > 2048 ||
      !Array.isArray(world.campaigns) || world.campaigns.length > campaignLimit) throw new Error('Неверные данные дипломатии')
  const states = new Set(world.villages.map(v => v.state))
  const pairs = new Set<string>()
  const wars = new Set<string>()
  for (const pair of world.relations) {
    if (!pair || !states.has(pair.a) || !states.has(pair.b) || pair.a >= pair.b ||
        !Object.hasOwn(stances, pair.stance) || !integer(pair.trust, -100, 100) ||
        !integer(pair.until, 0, Number.MAX_SAFE_INTEGER)) throw new Error('Неверные отношения')
    const key = `${pair.a}:${pair.b}`
    if (pairs.has(key)) throw new Error('Повторяющиеся отношения')
    pairs.add(key)
    if (pair.stance === 'war') wars.add(key)
  }
  for (const c of world.campaigns) {
    const home = c && world.villages.find(v => v.id === c.home)
    const target = c && world.villages.find(v => v.id === c.target)
    if (!home || !target || !wars.has(`${Math.min(home.state, target.state)}:${Math.max(home.state, target.state)}`) ||
        !point(c.at) || !integer(c.strength, 1, 24) || !integer(c.siege, 0, 3) ||
        !integer(c.started, 0, world.tick) || !Array.isArray(c.route) || c.route.length > 55) {
      throw new Error('Неверные данные похода')
    }
    let at = c.at
    for (let i = c.route.length - 1; i >= 0; i--) {
      const next = c.route[i]
      if (!point(next) || !neighbors(at, size).includes(next)) throw new Error('Неверный маршрут ополчения')
      at = next
    }
  }
  if (needsHistory) assignObjectIds(world, true)
  if (!validObjectIds(world)) throw new Error('Неверные идентификаторы сущностей')
  if (!integer(world.nextEventId, 1, Number.MAX_SAFE_INTEGER) || !Array.isArray(world.history) ||
      world.history.length > recentHistoryLimit) throw new Error('Неверная история')
  let previous: GameEvent | undefined
  for (const event of world.history) {
    if (!event || !Object.hasOwn(eventTypes, event.type) ||
        event.category !== eventTypes[event.type].category || event.importance !== eventTypes[event.type].importance ||
        !integer(event.id, (previous?.id ?? 0) + 1, world.nextEventId - 1) ||
        !integer(event.tick, previous?.tick ?? 0, world.tick) || (event.at !== null && !point(event.at)) ||
        typeof event.source !== 'string' || event.source.length > 48 || typeof event.label !== 'string' ||
        event.label.length > 240 || !Array.isArray(event.entities) || event.entities.length > 16 ||
        !event.entities.every(ref => ref && ['person', 'village', 'building', 'animal', 'ship', 'campaign', 'state', 'deposit'].includes(ref.kind) &&
          (integer(ref.id as number, 1, Number.MAX_SAFE_INTEGER) || objectSequence(ref.id) > 0)) ||
        !event.data || typeof event.data !== 'object' || Array.isArray(event.data) ||
        Object.keys(event.data).length > 24 || !Object.entries(event.data).every(([key, value]) => key.length <= 48 &&
          (value === null || typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value)) ||
          (typeof value === 'string' && value.length <= 240)))) throw new Error('Неверное событие истории')
    previous = event
  }
  return world
}
