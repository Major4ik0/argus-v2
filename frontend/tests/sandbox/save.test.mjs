import assert from 'node:assert/strict'
import { test } from 'node:test'
import { simulationClock } from '../../src/sandbox/clock.ts'
import { saveController } from '../../src/sandbox/saveController.ts'
import { readWorld, saveVersion, snapshot } from '../../src/sandbox/storage.ts'
import { SaveConflict } from '../../src/sandbox/worldStore.ts'
import { historical } from './historical.mjs'
import { portWorld } from './fixtures.mjs'

test('all seven legacy save boundaries retain residents, tick, seed and buildings', () => {
  for (let version = 1; version <= 7; version++) {
    const input = historical(version)
    const world = readWorld(input)
    assert.equal(world.version, saveVersion, `migration v${version}`)
    assert.equal(world.seed, input.seed)
    assert.equal(world.tick, input.tick)
    assert.deepEqual(world.people.map(p => p.id), input.people.map(p => p.id))
    assert.ok(world.houses.some(h => h.kind === 'house'))
    if (version <= 2) assert.ok(world.houses.some(h => h.kind === 'farm'))
    assert.deepEqual(readWorld(snapshot(world)), world)
  }
})

test('controller flushes later changes after the first queued, consistent snapshot', async () => {
  const { world } = portWorld()
  const snapshots = []
  let release
  const store = { write: async (_, revision, payload) => {
    snapshots.push(payload)
    if (snapshots.length === 1) await new Promise(resolve => { release = resolve })
    return { id: 'm', revision: revision + 1 }
  } }
  const controller = saveController(store, { id: 'm', revision: 1 }, world, () => {})
  controller.change()
  const pending = controller.flush()
  world.tick++
  world.terrain[0] = 4
  controller.change()
  assert.equal(snapshots[0].tick, 0)
  assert.equal(snapshots[0].terrain[0], 0)
  assert.equal(controller.flush(), pending)
  release()
  assert.equal(await pending, true)
  assert.equal(snapshots[1].tick, 1)
  assert.equal(snapshots[1].terrain[0], 4)
  assert.equal(controller.dirty, false)
})

test('retry after quota failure, stop after conflict and retain the dirty world', async () => {
  const { world } = portWorld()
  const messages = []
  let calls = 0
  const store = { write: async (_, revision) => {
    calls++
    if (calls === 1) throw new DOMException('Full', 'QuotaExceededError')
    if (calls === 3) throw new SaveConflict()
    return { id: 'm', revision: revision + 1 }
  } }
  const controller = saveController(store, { id: 'm', revision: 1 }, world, error => messages.push(error))
  controller.change()
  assert.equal(await controller.flush(), false)
  assert.equal(controller.dirty, true)
  assert.equal(messages[0].name, 'QuotaExceededError')
  assert.equal(await controller.flush(), true)
  controller.change()
  assert.equal(await controller.flush(), false)
  assert.equal(controller.conflict, true)
  assert.equal(controller.dirty, true)
  await controller.flush()
  assert.equal(calls, 3)
})

test('clock never accumulates paused time, resets after visibility and bounds work each frame', () => {
  const clock = simulationClock()
  assert.equal(clock.frame(0, 1), 0)
  assert.equal(clock.frame(249, 1), 0)
  assert.equal(clock.frame(250, 1), 1)
  assert.equal(clock.frame(2000, 16), 4)
  assert.equal(clock.frame(2250, 0), 0)
  clock.reset()
  assert.equal(clock.frame(999999, 16), 0)
  assert.equal(clock.frame(1000015, 16), 1)
})

test('v7 in-progress colony migrates supplies already removed by the old launch', () => {
  const { world, home, port } = portWorld()
  const legacy = snapshot(world)
  legacy.version = 7
  delete legacy.voyages
  legacy.villages[0].food = 64
  legacy.villages[0].wood = 32
  legacy.ships = [{ kind: 'colony', home: home.id, destination: 250 * 512 + 182,
    at: port.at + 1, route: [port.at + 2], returning: false,
    passengers: world.people.slice(0, 3).map(p => p.id) }]
  const next = readWorld(legacy)
  assert.equal(next.ships[0].status, 'IN_TRANSIT')
  assert.equal(next.ships[0].origin, port.at)
  assert.equal(next.ships[0].food, 16)
  assert.equal(next.villages[0].food, 64)
})
