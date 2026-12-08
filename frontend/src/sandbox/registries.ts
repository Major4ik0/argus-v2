type SurfaceRule = { id: string; name: string; walkable: boolean; navigable: boolean; build: boolean; growth: number;
  cost: number; habitability: number; burns: boolean; water: 'flood' | 'extinguish' | 'quench'; deposits: readonly string[];
  color: readonly [number, number, number] }
const surface = (id: string, name: string, color: SurfaceRule['color'], walkable: boolean,
  navigable: boolean, build: boolean, growth: number, cost: number, habitability: number, burns: boolean,
  water: SurfaceRule['water'], deposits: readonly string[] = []): SurfaceRule =>
  ({ id, name, color, walkable, navigable, build, growth, cost, habitability, burns, water, deposits })

const rocks = ['stone', 'ore', 'copper', 'coal', 'gold', 'silver', 'gem', 'crystal']
export const surfaces = {
  0: surface('deep', 'Глубокий океан', [15, 58, 76], false, true, false, 0, 0, 0, false, 'extinguish', ['fish']),
  1: surface('shoal', 'Мелководье', [29, 100, 107], false, true, false, 0, 0, 0, false, 'extinguish', ['fish', 'clay', 'fresh']),
  2: surface('sand', 'Песок', [215, 187, 120], true, false, true, 0, 2, 35, false, 'flood', ['sand', 'clay']),
  3: surface('grass', 'Трава', [117, 153, 78], true, false, true, 100, 1, 100, true, 'flood', ['food', 'wood', 'stone', 'ore']),
  4: surface('legacyForest', 'Лес прежних карт', [47, 105, 66], true, false, false, 100, 1, 90, true, 'flood', ['wood', 'food', 'stone', 'ore', 'gem']),
  5: surface('rock', 'Каменистая поверхность', [119, 124, 113], false, false, false, 0, 0, 0, false, 'flood', rocks),
  6: surface('ocean', 'Океан', [21, 78, 102], false, true, false, 0, 0, 0, false, 'extinguish', ['fish']),
  7: surface('soil', 'Почва', [147, 120, 83], true, false, true, 75, 1, 80, true, 'flood', ['clay', 'food', 'wood', ...rocks]),
  8: surface('hill', 'Холмы', [119, 134, 83], true, false, true, 60, 2, 65, true, 'flood', rocks),
  9: surface('mountain', 'Горы', [144, 143, 148], false, false, false, 0, 0, 0, false, 'flood', rocks),
  10: surface('snow', 'Снег', [210, 222, 222], true, false, true, 30, 2, 30, true, 'flood', ['stone', 'coal', 'wood']),
  11: surface('ice', 'Лёд', [151, 196, 209], true, false, false, 0, 3, 10, false, 'flood'),
  12: surface('lava', 'Лава', [222, 91, 48], false, false, false, 0, 0, 0, false, 'quench', ['crystal']),
} as const
export type Surface = keyof typeof surfaces
export const terrainNames = Object.values(surfaces).map(surface => surface.name)
export const surfaceAt = (id: number) => surfaces[id as Surface]

type BiomeRule = { name: string; color: readonly [number, number, number]; temperature: readonly [number, number];
  humidity: readonly [number, number]; fertility: number; vegetation: string; resources: readonly string[];
  settlement: number; adaptation: number; spread: number; neighbors: readonly number[] }
const biome = (name: string, color: BiomeRule['color'], temperature: BiomeRule['temperature'], humidity: BiomeRule['humidity'],
  fertility: number, vegetation: string, resources: readonly string[], settlement: number, adaptation: number, spread: number, neighbors: readonly number[]): BiomeRule =>
  ({ name, color, temperature, humidity, fertility, vegetation, resources, settlement, adaptation, spread, neighbors })
export const biomes = {
  0: biome('Луга', [127, 170, 82], [35, 185], [40, 170], 200, 'травы', ['food','stone','ore'], 100, 0, 4, [1,4,6]),
  1: biome('Лиственный лес', [68, 129, 68], [85, 180], [135, 220], 216, 'широколиственные деревья', ['wood','food','clay','ore'], 95, 0, 5, [0,2,3]),
  2: biome('Хвойный лес', [53, 108, 91], [43, 107], [92, 207], 165, 'хвойные деревья', ['wood','coal','stone'], 73, 1, 5, [0,1,7,8]),
  3: biome('Джунгли', [35, 125, 86], [165, 255], [175, 255], 235, 'тропические деревья', ['wood','gold','food'], 65, 1, 7, [1,4,6]),
  4: biome('Саванна', [170, 157, 69], [149, 255], [54, 160], 155, 'сухие травы и акации', ['food','copper','clay'], 74, 1, 3, [0,3,5]),
  5: biome('Пустыня', [203, 165, 99], [130, 255], [0, 86], 52, 'ксерофиты', ['sand','copper','gold'], 29, 3, 4, [4,9,10]),
  6: biome('Болото', [84, 105, 69], [90, 215], [195, 255], 156, 'осока и ивы', ['clay','fresh','food'], 45, 2, 4, [0,1,3,11]),
  7: biome('Тундра', [137, 151, 125], [0, 78], [0, 150], 67, 'лишайники', ['stone','coal'], 41, 2, 3, [2,8,9]),
  8: biome('Заснеженный лес', [131, 167, 162], [0, 64], [120, 255], 97, 'морозостойкие хвойные', ['wood','silver'], 55, 2, 4, [2,7,9]),
  9: biome('Горный', [142, 131, 139], [0, 255], [0, 255], 42, 'горные травы', ['stone','ore','silver','gem','crystal'], 30, 2, 0, [5,7,8,10,12]),
  10: biome('Вулканический', [159, 84, 70], [125, 255], [0, 170], 45, 'пионерные травы', ['coal','copper','gold','crystal'], 12, 4, 0, [5,9,12]),
  11: biome('Грибной', [149, 93, 120], [75, 188], [165, 255], 185, 'грибницы', ['food','clay'], 55, 1, 3, [1,6,13]),
  12: biome('Кристаллический', [118, 116, 178], [0, 190], [25, 210], 86, 'минеральные наросты', ['crystal','gem','silver'], 50, 1, 2, [9,10,14]),
  13: biome('Зачарованный', [86, 162, 144], [80, 195], [125, 242], 224, 'светящиеся деревья', ['wood','food','gem'], 80, 0, 3, [1,11,14]),
  14: biome('Проклятый', [111, 81, 127], [0, 230], [20, 200], 73, 'чёрные кустарники', ['coal','gem','crystal'], 25, 4, 2, [10,12,13]),
  15: biome('Океанический', [34, 96, 129], [0, 255], [0, 255], 0, 'водоросли', ['fish','fresh'], 0, 0, 0, []),
} as const
export type Biome = keyof typeof biomes
export const biomeAt = (id: number) => biomes[id as Biome]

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
export const deposits = {
  stone: { name: 'Камень', stock: 52, rarity: .9, renew: false },
  ore: { name: 'Железная руда', stock: 52, rarity: .8, renew: false },
  gem: { name: 'Драгоценные камни', stock: 16, rarity: .065, renew: false },
  copper: { name: 'Медная руда', stock: 44, rarity: .55, renew: false },
  coal: { name: 'Уголь', stock: 48, rarity: .55, renew: false },
  gold: { name: 'Золото', stock: 28, rarity: .08, renew: false },
  silver: { name: 'Серебро', stock: 32, rarity: .14, renew: false },
  crystal: { name: 'Кристаллы', stock: 26, rarity: .2, renew: false },
  clay: { name: 'Глина', stock: 48, rarity: .62, renew: false },
  sand: { name: 'Песок', stock: 55, rarity: .75, renew: false },
  fresh: { name: 'Пресная вода', stock: 60, rarity: .52, renew: true },
  fish: { name: 'Рыба', stock: 44, rarity: .8, renew: true },
  wood: { name: 'Древесина', stock: 40, rarity: .85, renew: true },
  food: { name: 'Дикорастущие продукты', stock: 36, rarity: .79, renew: true },
} as const
export type Resource = keyof typeof deposits
export const resourceNames = Object.fromEntries(Object.entries(deposits).map(([id, value]) => [id, value.name])) as Record<Resource, string>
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
