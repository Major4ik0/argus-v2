export const surfaces = {
  0: { id: 'ocean', name: 'Океан', walkable: false, navigable: true, color: [15, 58, 76] },
  1: { id: 'shoal', name: 'Мелководье', walkable: false, navigable: true, color: [29, 100, 107] },
  2: { id: 'sand', name: 'Песок', walkable: true, navigable: false, color: [215, 187, 120] },
  3: { id: 'grass', name: 'Трава', walkable: true, navigable: false, color: [117, 153, 78] },
  4: { id: 'forest', name: 'Лес', walkable: true, navigable: false, color: [47, 105, 66] },
  5: { id: 'rock', name: 'Камень', walkable: false, navigable: false, color: [119, 124, 113] },
} as const
export type Surface = keyof typeof surfaces
export const terrainNames = Object.values(surfaces).map(surface => surface.name)

export const biomes = {
  marine: { surfaces: [0, 1], name: 'Морской' },
  coast: { surfaces: [2], name: 'Прибрежный' },
  temperate: { surfaces: [3, 4], name: 'Умеренный' },
  upland: { surfaces: [5], name: 'Каменистый' },
} as const satisfies Record<string, { surfaces: readonly Surface[]; name: string }>

export const species = {
  human: { name: 'Человек', diet: 'omnivore', settlement: true },
  grazer: { name: 'Косуля', diet: 'herbivore', settlement: false },
  fox: { name: 'Лиса', diet: 'predator', settlement: false },
} as const
export const fauna = { grazer: species.grazer.name, fox: species.fox.name }
export const resources = {
  food: { name: 'еда', limit: 240 }, wood: { name: 'древесина', limit: 120 },
  stone: { name: 'камень', limit: 120, deposit: 52 },
  ore: { name: 'железная руда', limit: 120, deposit: 52 },
  gem: { name: 'самоцветы', limit: 120, deposit: 16 },
} as const
export const resourceNames = { stone: resources.stone.name, ore: resources.ore.name, gem: resources.gem.name }
export const buildingNames = { house: 'Жильё', farm: 'Ферма', store: 'Склад', workshop: 'Мастерская', mine: 'Шахта', forge: 'Кузница', port: 'Порт' }
export const buildingDefinitions = {
  house: { work: 5, maxLevel: 3 }, farm: { work: 8, maxLevel: 1 }, store: { work: 8, maxLevel: 1 },
  workshop: { work: 8, maxLevel: 1 }, mine: { work: 8, maxLevel: 1 }, forge: { work: 8, maxLevel: 1 }, port: { work: 8, maxLevel: 1 },
} as const satisfies Record<keyof typeof buildingNames, { work: number; maxLevel: number }>

export const professions = {
  auto: 'Автовыбор', wood: 'Лесоруб', food: 'Собиратель', build: 'Строитель',
  scout: 'Разведчик', stone: 'Каменотёс', mine: 'Шахтёр', craft: 'Ремесленник', farm: 'Земледелец',
}
export const traits = { none: 'Без черты', prospector: 'Рудознатец', artisan: 'Умелые руки' }
export const traitEffects = { none: 'Обычные способности', prospector: 'Радиус разведки увеличен с 32 до 46 клеток', artisan: '+25 пунктов к шансу качественного изделия' }
export const toolNames = { pick: 'кирка', axe: 'топор', hoe: 'мотыга' }
export const attributes = { health: { min: 1, max: 100 }, skill: { min: 0, max: 100 } } as const
export const diseases = { fever: { duration: 96, recovery: 96, healthLoss: 4 } } as const
export const effects = { fire: { period: 8 }, rain: { clears: 'fire' }, fever: { disease: 'fever' }, heal: { clears: 'fever' } } as const
export const powers = { fever: 'Лихорадка', heal: 'Исцеление', quake: 'Землетрясение', grove: 'Роща' }
export const laws = { regrowth: { default: true }, weather: { default: true } } as const
export const stances = { neutral: 'Нейтралитет', alliance: 'Союз', war: 'Война', truce: 'Перемирие' }
export const missionNames = { fish: 'Рыболовное судно', trade: 'Торговый баркас', colony: 'Судно переселенцев' }
export const voyageStates = ['PLANNED', 'DEPARTED', 'IN_TRANSIT', 'RETURNING', 'COMPLETED', 'CANCELLED', 'LOST'] as const
export const traditions = { land: 'Хранители полей', craft: 'Каменные мастера', sea: 'Приливные мореходы' }

export const eventTypes = {
  birth: { category: 'population', importance: 'normal' }, death: { category: 'population', importance: 'normal' },
  settlement: { category: 'civilization', importance: 'major' }, construction: { category: 'civilization', importance: 'normal' },
  diplomacy: { category: 'civilization', importance: 'normal' }, war_started: { category: 'civilization', importance: 'major' },
  war_ended: { category: 'civilization', importance: 'major' }, voyage: { category: 'civilization', importance: 'normal' },
  disease: { category: 'nature', importance: 'normal' }, disaster: { category: 'nature', importance: 'major' },
  player: { category: 'player', importance: 'normal' }, trade: { category: 'civilization', importance: 'normal' },
  craft: { category: 'civilization', importance: 'normal' }, discovery: { category: 'civilization', importance: 'normal' },
  tradition: { category: 'civilization', importance: 'normal' }, weather: { category: 'nature', importance: 'normal' },
  legacy: { category: 'legacy', importance: 'normal' },
} as const
