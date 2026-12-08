import assert from 'node:assert/strict'
import { test } from 'node:test'
import { settle, makeWorld, makeWorldAsync, stepWorld, reach } from '../../src/sandbox/world.ts'
import { simulationSession } from '../../src/sandbox/commands.ts'
import { canBuild, mapKinds, mapSizes, settingsDefault, water, sea } from '../../src/sandbox/landscape.ts'
import { flowTarget } from '../../src/sandbox/generation.ts'
import { readWorld, portableWorld, snapshot } from '../../src/sandbox/storage.ts'
import { historical } from './historical.mjs'
import { neighbors } from '../../src/sandbox/navigation.ts'
import { searchWater } from '../../src/sandbox/sailing.ts'
import { deposits } from '../../src/sandbox/registries.ts'
import { createWorkerEngine } from '../../src/sandbox/workerProtocol.ts'

const setup = (size = 128, rest = {}) => ({ ...settingsDefault, size, rivers: 80, lakes: 80, ...rest })

test('all map widths allocate compact, independent layers with deterministic bytes', () => {
  for (const size of mapSizes) {
    const a = makeWorld(734, 'continents', setup(size))
    const b = makeWorld(734, 'continents', setup(size))
    assert.equal(a.terrain.length, size ** 2)
    for (const bytes of Object.values(a.layers)) assert.ok(bytes instanceof Uint8Array && bytes.length === size ** 2)
    assert.notEqual(a.layers.height.buffer, a.layers.fertility.buffer)
    assert.deepEqual(a, b)
    const json = JSON.stringify(portableWorld(a))
    const restored = readWorld(JSON.parse(json))
    assert.deepEqual(snapshot(restored), snapshot(a))
  }
})

test('presets, climate, island counts, vegetation and resource settings change the seeded world', () => {
  const starts = Object.keys(mapKinds).map(kind => makeWorld(72, kind, setup()))
  assert.equal(new Set(starts.map(world => Buffer.from(world.terrain).toString('base64'))).size, starts.length)
  const blank = starts.find(world => world.kind === 'blank')
  assert.equal(blank.deposits.length + blank.animals.length, 0)
  assert.ok(blank.terrain.every(value => value === 6))
  const cold = starts.find(world => world.kind === 'ice')
  const desert = starts.find(world => world.kind === 'desert')
  assert.ok(cold.terrain.includes(10))
  assert.ok(desert.layers.biome.includes(5))
  assert.ok(starts.find(world => world.kind === 'mountains').terrain.includes(9))
  const a = makeWorld(42, 'archipelago', setup(256, { plants: 0, resources: 0, islands: 0 }))
  const b = makeWorld(42, 'archipelago', setup(256, { plants: 100, resources: 100, islands: 100 }))
  assert.ok(a.layers.vegetation.every(value => value === 0))
  assert.ok(b.layers.vegetation.includes(255))
  assert.equal(a.deposits.length, 0)
  assert.ok(b.deposits.length > 30)
  assert.notDeepEqual(a.terrain, b.terrain)
  const locations = new Set()
  for (const deposit of b.deposits) {
    assert.ok(Object.hasOwn(deposits, deposit.kind) && !locations.has(deposit.at))
    locations.add(deposit.at)
  }
  assert.ok(new Set(b.deposits.map(deposit => deposit.kind)).size > 5)
})

test('generated flow is orthogonal and downhill, with fresh inland water and salt mouths', () => {
  const world = makeWorld(19, 'mainland', setup(512, { rivers: 100, lakes: 100 }))
  assert.ok(world.layers.water.includes(water.source))
  assert.ok(world.layers.water.includes(water.lake))
  assert.ok(world.layers.water.includes(water.mouth))
  for (let at = 0; at < world.terrain.length; at++) {
    const direction = world.layers.flow[at]
    if (!direction) continue
    const next = flowTarget(at, direction, world.size)
    assert.ok(neighbors(at, world.size).includes(next))
    assert.ok(world.layers.height[next] < world.layers.height[at])
    assert.ok(!sea(world, at))
  }
})

test('non-512 editor commands update related layers and undo is paused and bounded', () => {
  const world = makeWorld(1, 'blank', setup())
  const engine = simulationSession(world)
  const tile = 127 * 128 + 127
  const edit = (tool, value, points = [tile]) => engine.dispatch({ type: 'edit', tool, value, points, radius: 0 })
  assert.equal(edit('land', 0).changed, true)
  assert.ok(canBuild(world, tile))
  assert.equal(edit('temperature', 191).changed, true)
  assert.equal(world.layers.temperature[tile], 191)
  assert.ok(engine.dispatch({ type: 'undo' }).ok)
  assert.notEqual(world.layers.temperature[tile], 191)
  assert.ok(engine.dispatch({ type: 'redo' }).ok)
  assert.equal(world.layers.temperature[tile], 191)
  assert.ok(edit('forest', 0).changed && world.layers.vegetation[tile] > 160)
  assert.ok(edit('deposit', 'wood').changed)
  assert.ok(world.deposits.some(d => d.at === tile && d.kind === 'wood'))
  assert.ok(engine.dispatch({ type: 'undo' }).ok)
  assert.equal(world.deposits.length, 0)
  assert.equal(edit('land', 0, [128 ** 2]).ok, false)
  assert.equal(neighbors(tile, 128).length, 2)
  engine.advance(1)
  assert.equal(engine.dispatch({ type: 'undo' }).ok, false)
})

test('changing land and salt water invalidates routes without wrapping or overlapping freshwater', () => {
  const world = makeWorld(7, 'blank', setup())
  const engine = simulationSession(world)
  const edit = (tool, points) => engine.dispatch({ type: 'edit', tool, value: 0, points, radius: 0 })
  assert.equal(edit('land', [127, 128]).changed, true)
  assert.equal(reach(world, 127, 40, at => at === 128), undefined)
  const start = 2 * world.size
  assert.ok(searchWater(world, [start], at => at === start + 10).status === 'found')
  edit('lake', [start + 10])
  assert.equal(searchWater(world, [start], at => at === start + 10).status, 'unreachable')
  const town = settle(world, 127, 1)
  assert.ok(town)
  edit('lake', [127])
  assert.ok(world.history.some(event => event.type === 'death'))
  assert.equal(engine.dispatch({ type: 'undo' }).ok, false)
  assert.doesNotThrow(() => readWorld(snapshot(world)))
})

test('v1 through v10 retain old surface bytes and deterministic migration', () => {
  for (let version = 1; version <= 10; version++) {
    const old = historical(version)
    const world = readWorld(old)
    assert.equal(world.size, 512)
    assert.equal(world.people.length, old.people.length)
    assert.deepEqual(world.terrain, Uint8Array.from(old.terrain))
    assert.deepEqual(world.layers, readWorld(old).layers)
  }
})

test('cooperative generation matches sync generation and supports asynchronous cancellation', async () => {
  const progress = []
  const controller = new AbortController()
  const world = await makeWorldAsync(19, 'island', setup(), controller.signal, value => progress.push(value))
  assert.deepEqual(world, makeWorld(19, 'island', setup()))
  assert.equal(progress.at(-1), 100)
  assert.ok(progress.every((value, i) => i === 0 || value > progress[i - 1]))
  await assert.rejects(makeWorldAsync(19, 'island', setup(768), controller.signal, () => controller.abort()),
    { name: 'AbortError' })
  const worker = createWorkerEngine()
  assert.equal(worker({ type: 'load', requestId: 1, world: snapshot(world), ackOnly: true }).type, 'ready')
  const at = world.terrain.findIndex((_tile, index) => canBuild(world, index))
  const reply = worker({ type: 'batch', requestId: 2, expectedRevision: 0, steps: 0,
    commands: [{ type: 'edit', tool: 'moisture', value: 102, points: [at], radius: 0 }] })
  assert.equal(reply.type, 'delta')
  assert.ok(reply.positions.includes(at) && reply.layers.length === reply.positions.length * 8)
  for (let i = 0; i < 32; i++) stepWorld(world, () => {})
  assert.doesNotThrow(() => readWorld(snapshot(world)))
})

test('all supported widths route in the last rows without crossing the row seam', () => {
  for (const size of mapSizes) {
    const world = makeWorld(50, 'blank', setup(size))
    const y = size - 2
    const start = y * size + size - 9
    const ground = Array.from({ length: 9 }, (_, i) => start + i)
    const engine = simulationSession(world)
    assert.ok(engine.dispatch({ type: 'edit', tool: 'land', value: 0, points: ground, radius: 0 }).ok)
    assert.equal(reach(world, start, 14, at => at === start + 8)?.route.length, 8)
    assert.equal(reach(world, start + 8, 14, at => at === start + 9), undefined)
    const open = size * (size - 1)
    assert.equal(searchWater(world, [open], at => at === open + 8).status, 'found')
  }
})

test('fertility changes real farm production on a modern map', async () => {
  const { newBuilding, performIndustry } = await import('../../src/sandbox/industry.ts')
  const world = makeWorld(18, 'blank', setup())
  const session = simulationSession(world)
  const at = 128 * 17 + 21
  assert.ok(session.dispatch({ type: 'edit', tool: 'land', value: 0, points: [at], radius: 1 }).ok)
  const town = settle(world, at, 4)
  assert.ok(town)
  town.food = 0
  const farm = newBuilding(at, town.id, 'farm', 0)
  const worker = world.people[0]
  worker.job = 'farm'
  assert.ok(session.dispatch({ type: 'edit', tool: 'fertility', value: 40, points: [at], radius: 0 }).ok)
  performIndustry(world, worker, town, [farm])
  const low = town.food
  town.food = 0
  assert.ok(session.dispatch({ type: 'edit', tool: 'fertility', value: 240, points: [at], radius: 0 }).ok)
  performIndustry(world, worker, town, [farm])
  assert.ok(town.food > low)
})
