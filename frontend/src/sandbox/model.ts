import type { GenerationSettings, Landscape, mapKinds } from './landscape.ts'
import type {
  buildingNames, eventTypes, fauna, laws, missionNames, powers, professions,
  resourceNames, stances, toolNames, traditions, traits, voyageStates,
} from './registries.ts'

export const populationLimit = 5_000
export const villageLimit = 512
export const buildingLimit = 2_048
export const animalLimit = 128
export const shipLimit = 24
export const campaignLimit = 12

export type EntityId = number
export type EntityKind = 'person' | 'village' | 'building' | 'animal' | 'ship' | 'campaign' | 'state' | 'deposit'
export type EntityRef = { kind: EntityKind; id: EntityId | string }
export type ObjectIdentity = { objectId?: string }
export type PositionedEntity = { id: EntityId; at: number }
export type BuildingKind = keyof typeof buildingNames
export type Profession = keyof typeof professions
export type Job = Exclude<Profession, 'auto'>
export type Trait = keyof typeof traits
export type Tool = { kind: keyof typeof toolNames; material: 'stone' | 'iron'; quality: 'normal' | 'rare'; durability: number }
export type Building = { at: number; village: EntityId; kind: BuildingKind; level: number; work: number; priority: boolean; deposit: number | null } & ObjectIdentity
export type Deposit = { at: number; kind: keyof typeof resourceNames; remaining: number; revealed: boolean } & ObjectIdentity
export type Skills = Record<Job, number>
export type Settler = PositionedEntity & {
  village: EntityId; job: Job; route: number[]; born: number; health: number; profession: Profession; trait: Trait
  skills: Skills; tool: Tool | null; work: number | null; assigned: number | null
  startingAge: number; parents: EntityId[]; partner: EntityId | null; lastChild: number | null
}
export type Tradition = keyof typeof traditions
export type Culture = { kind: Tradition; knowledge: number }
export type Village = {
  id: EntityId; state: EntityId; center: number; wood: number; food: number; stone: number; ore: number; gem: number
  tools: Tool[]; stonePick: boolean; crafted: number; culture: Culture | null
}
export type Species = keyof typeof fauna
export type Animal = { at: number; kind: Species; energy: number } & ObjectIdentity
export type Power = keyof typeof powers
export type Law = keyof typeof laws
export type Stance = keyof typeof stances
export type Relation = { a: EntityId; b: EntityId; stance: Stance; trust: number; until: number }
export type Campaign = { home: EntityId; target: EntityId; at: number; route: number[]; strength: number; siege: number; started: number } & ObjectIdentity
export type VoyageState = typeof voyageStates[number]
export type Vessel = {
  kind: keyof typeof missionNames; home: EntityId; destination: number; at: number; route: number[]; origin: number
  status: VoyageState; food: number; wood: number; travelled: number; replan: boolean; retries: number; retryAt: number
  reason: string; passengers: EntityId[]
} & ObjectIdentity
export type VoyageLog = {
  tick: number; home: EntityId; destination: number; origin: number; kind: Vessel['kind']
  status: 'COMPLETED' | 'CANCELLED' | 'LOST'; reason: string
}
export type SurveyProgress = { completed: number[]; origin: number | null; processed: number }
export type EventType = keyof typeof eventTypes
export type EventData = Record<string, string | number | boolean | null>
export type GameEvent = {
  id: number; tick: number; type: EventType; category: typeof eventTypes[EventType]['category']
  importance: typeof eventTypes[EventType]['importance']; source: string; entities: EntityRef[]
  at: number | null; data: EventData; label: string
}
export type MapKind = keyof typeof mapKinds
export type World = {
  kind: MapKind; size: number; generation: GenerationSettings | null; layers: Landscape; fire: number[]; events: string[]; history: GameEvent[]; nextEventId: number
  seed: number; tick: number; nextId: number; nextObjectId: number; terrain: Uint8Array
  villages: Village[]; people: Settler[]; houses: Building[]; deposits: Deposit[]
  ships: Vessel[]; voyages: VoyageLog[]; seaSurvey: SurveyProgress
  animals: Animal[]; fever: Record<number, number>; laws: Record<Law, boolean>
  relations: Relation[]; campaigns: Campaign[]
}
