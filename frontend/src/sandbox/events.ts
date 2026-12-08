import { eventTypes } from './registries.ts'
import type { EntityRef, EventData, EventType, GameEvent, World } from './model.ts'

export const recentHistoryLimit = 2048
export const archivedHistoryLimit = 2048

export function record(world: World, label: string, type: EventType = 'legacy', source = 'simulation',
  entities: EntityRef[] = [], at: number | null = null, data: EventData = {}, showInFeed = true) {
  if (showInFeed) {
    world.events.unshift(label)
    world.events.length = Math.min(world.events.length, 20)
  }
  const { category, importance } = eventTypes[type]
  const event: GameEvent = { id: world.nextEventId++, tick: world.tick, type, category, importance, source, entities, at, data, label }
  world.history.push(event)
  if (world.history.length > recentHistoryLimit) world.history.splice(0, world.history.length - recentHistoryLimit)
  return event
}

export function migrateHistory(labels: string[], tick: number) {
  return [...labels].reverse().map((label, index): GameEvent => ({
    id: index + 1, tick, type: 'legacy', ...eventTypes.legacy, source: 'migration', entities: [], at: null,
    data: { originalTickKnown: false }, label,
  }))
}
