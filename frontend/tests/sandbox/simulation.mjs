import assert from 'node:assert/strict'
import { cells, makeWorld, settle, stepWorld } from '../../src/sandbox/world.ts'
import { readWorld, snapshot } from '../../src/sandbox/storage.ts'

export function verify(world) {
  readWorld(snapshot(world))
  const entities = [...world.people, ...world.villages]
  assert.equal(new Set(entities.map(e => e.id)).size, entities.length)
  assert.equal(new Set(world.ships.flatMap(s => s.passengers)).size, world.ships.flatMap(s => s.passengers).length)
  const people = new Map(world.people.map(p => [p.id, p]))
  for (const p of world.people) {
    assert.ok(p.at >= 0 && p.at < cells)
    assert.ok(world.villages.some(v => v.id === p.village))
    assert.ok(p.parents.every(id => id < p.id))
    if (p.partner && people.has(p.partner)) assert.equal(people.get(p.partner).partner, p.id)
  }
  for (const v of world.villages) assert.ok([v.food, v.wood, v.ore, v.stone, v.gem].every(quantity => quantity >= 0))
}

export function islandScenario() {
  const world = makeWorld(42, 'island')
  settle(world, 250 * 512 + 213)
  for (let tick = 0; tick < 1500; tick++) {
    stepWorld(world, () => {})
    if (tick % 96 === 0) verify(world)
  }
  assert.ok(world.people.some(person => person.tool?.material === 'iron'))
  verify(world)
  return world
}
