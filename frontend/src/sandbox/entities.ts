import type { EntityKind, EntityRef, ObjectIdentity, World } from './model.ts'

const pattern = /^o[1-9]\d{0,14}$/
export const objectSequence = (id: unknown) =>
  typeof id === 'string' && pattern.test(id) ? Number(id.slice(1)) : 0

export function identify<T extends object>(world: World, entity: T): T & ObjectIdentity {
  const identified = entity as T & ObjectIdentity
  if (!identified.objectId) identified.objectId = `o${world.nextObjectId++}`
  return identified
}

export function assignObjectIds(world: World, reset = false) {
  if (reset) world.nextObjectId = 1
  for (const list of [world.houses, world.deposits, world.animals, world.ships, world.campaigns]) {
    for (const object of list) {
      if (reset) delete object.objectId
      identify(world, object)
    }
  }
}

export function validObjectIds(world: World) {
  if (!Number.isSafeInteger(world.nextObjectId) || world.nextObjectId < 1 || world.nextObjectId > 1e15) return false
  const seen = new Set<string>()
  for (const list of [world.houses, world.deposits, world.animals, world.ships, world.campaigns]) {
    for (const object of list) {
      const sequence = objectSequence(object?.objectId)
      if (!object || !sequence || sequence >= world.nextObjectId || seen.has(object.objectId!)) return false
      seen.add(object.objectId!)
    }
  }
  return true
}

export function entityViews(world: World) {
  const states = new Map(world.villages.map(v => [v.id, v.state]))
  const objects = <T extends ObjectIdentity>(kind: EntityKind, items: readonly T[], position: (item: T) => number,
    village?: (item: T) => number) => items.filter(item => item.objectId).map(item => {
    const town = village?.(item) ?? null
    return { ref: { kind, id: item.objectId! } satisfies EntityRef, at: position(item), village: town,
      state: town === null ? null : states.get(town) ?? null }
  })
  return [
    ...world.people.map(p => ({ ref: { kind: 'person' as const, id: p.id }, at: p.at,
      village: p.village, state: states.get(p.village) ?? null })),
    ...world.villages.map(v => ({ ref: { kind: 'village' as const, id: v.id }, at: v.center, village: v.id, state: v.state })),
    ...objects('building', world.houses, b => b.at, b => b.village),
    ...objects('deposit', world.deposits, d => d.at),
    ...objects('animal', world.animals, a => a.at),
    ...objects('ship', world.ships, s => s.at, s => s.home),
    ...objects('campaign', world.campaigns, c => c.at, c => c.home),
  ]
}
