import { desktopEligible, platformAvailable } from '../../src/sandbox/platform.ts'
import { applyWorldDelta, projectWorld } from '../../src/sandbox/worldDelta.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { assignObjectIds, entityViews } from '../../src/sandbox/entities.ts'
import { recentHistoryLimit, record } from '../../src/sandbox/events.ts'
import { eventTypes, biomes, resources, buildingDefinitions, buildingNames, species, surfaces, professions } from '../../src/sandbox/registries.ts'
import { makeWorld, settle, stepWorld } from '../../src/sandbox/world.ts'
import { SpatialGrid } from '../../src/sandbox/spatial.ts'
import { replay, validCommand, simulationSession } from '../../src/sandbox/commands.ts'
import { createWorkerEngine, transferable } from '../../src/sandbox/workerProtocol.ts'
import { readWorld, snapshot } from '../../src/sandbox/storage.ts'
import { historical } from './historical.mjs'
import { tile } from './fixtures.mjs'

test('registries use stable IDs and simulation modules have no runtime import cycles', () => {
  assert.deepEqual(Object.keys(buildingDefinitions), Object.keys(buildingNames))
  assert.equal(new Set(Object.values(surfaces).map(surface => surface.id)).size, 13)
  assert.equal(Object.keys(biomes).length, 16)
  assert.ok(Object.values(biomes).flatMap(biome => biome.neighbors).every(id => Object.hasOwn(biomes, id)))
  assert.equal(resources.ore.deposit, 52)
  assert.ok(species.human.settlement && !species.fox.settlement)
  assert.ok(Object.hasOwn(professions, 'mine'))
  const active = new Set()
  const visited = new Set()
  const visit = filename => {
    assert.ok(!active.has(filename), `Cycle: ${[...active, filename].join(' → ')}`)
    if (visited.has(filename)) return
    const code = readFileSync(new URL(`../../src/sandbox/${filename}`, import.meta.url), 'utf8')
    assert.doesNotMatch(code, /\b(document|window|CanvasRenderingContext2D|React)\b/)
    active.add(filename)
    for (const match of code.matchAll(/^(?:import|export) (?!type\b)[\s\S]*?from '\.\/([a-zA-Z]+\.ts)'/gm)) visit(match[1])
    active.delete(filename)
    visited.add(filename)
  }
  visit('commands.ts')
  visit('workerProtocol.ts')
})

test('command validation and deterministic replay at the same tick', () => {
  const spot = tile(213, 250)
  const frames = [
    { tick: 0, command: { type: 'found', at: spot, count: 4 } },
    { tick: 0, command: { type: 'law', law: 'weather', enabled: false } },
    { tick: 1, command: { type: 'terrain', points: [spot + 1], surface: 4, radius: 0 } },
    { tick: 20, command: { type: 'attributes', id: 2, profession: 'craft', trait: 'artisan', health: 88, workplace: null } },
  ]
  const run = () => replay(makeWorld(42, 'island'), frames, 60)
  const a = run()
  assert.deepEqual(snapshot(a), snapshot(run()))
  assert.ok(a.history.some(event => event.type === 'player' && event.data.command === 'attributes'))
  assert.ok(a.history.some(event => event.type === 'settlement' && event.at === spot))
  const session = simulationSession(a)
  assert.equal(validCommand({ type: 'spawn', species: 'fox', at: 0, count: 199 }), false)
  assert.equal(session.dispatch({ type: 'terrain', points: [-1], surface: 3, radius: 2 }).ok, false)
  assert.equal(session.dispatch({ type: 'speed', speed: 4 }).speed, 4)
  assert.equal(session.dispatch({ type: 'pause' }).speed, 0)
  assert.equal(session.dispatch({ type: 'resume' }).speed, 4)
  assert.throws(() => replay(makeWorld(42), [...frames].reverse(), 60), /Посел|порядку|Житель/)
})

test('spatial queries are bounded, ordered and honor nearest ties', () => {
  const index = new SpatialGrid()
  index.add({ name: 'outside', at: tile(32, 63) }, tile(32, 63))
  index.add({ name: 'right', at: tile(32, 32) }, tile(32, 32))
  index.add({ name: 'left', at: tile(30, 32) }, tile(30, 32))
  index.add({ name: 'edge', at: tile(511, 511) }, tile(511, 511))
  assert.deepEqual(index.within(tile(31, 32), 1).map(item => item.name), ['right', 'left'])
  assert.equal(index.nearest(tile(31, 32), 2).name, 'right')
  assert.equal(index.within(tile(0, 0), 2).length, 0)
  assert.equal(index.within(tile(511, 511), 0).length, 1)
})

test('paged-history domain schema, bounded tail and v8 migration', () => {
  const legacy = historical(8)
  legacy.events = ['Старое событие']
  const restored = readWorld(legacy)
  assert.equal(restored.history[0].type, 'legacy')
  assert.equal(restored.history[0].data.originalTickKnown, false)
  const first = restored.nextEventId
  for (let i = 0; i < recentHistoryLimit + 144; i++) record(restored, 'Событие', 'player', 'test', [], 0, { i })
  assert.equal(restored.history.length, recentHistoryLimit)
  assert.equal(restored.history.at(-1).id, first + recentHistoryLimit + 143)
  assert.strictEqual(restored.history.at(-1).category, eventTypes.player.category)
  const damaged = snapshot(restored)
  damaged.history[1].id = damaged.history[0].id
  assert.throws(() => readWorld(damaged), /событие/)
  assert.deepEqual(readWorld(snapshot(restored)), restored)
})

test('stable objects and unique citizens survive a simulation and save with 5000 people', () => {
  const world = makeWorld(42, 'island')
  world.terrain.fill(3)
  for (let i = 0; i < 63; i++) {
    const x = 33 + i % 8 * 63, y = 33 + Math.floor(i / 8) * 63
    assert.ok(settle(world, tile(x, y), i === 62 ? 40 : 80))
    for (let dy = -9; dy <= 9; dy++) world.terrain[tile(x + 13, y + dy)] = 4
  }
  assert.equal(world.people.length, 5000)
  for (let tick = 0; tick < 140; tick++) stepWorld(world, () => {})
  assert.ok(world.people.some(person => person.work !== null))
  assignObjectIds(world)
  const refs = entityViews(world).map(view => view.ref.id)
  assert.equal(new Set(refs).size, refs.length)
  const decoded = readWorld(snapshot(world))
  assert.deepEqual(entityViews(decoded), entityViews(world))
  const broken = snapshot(world)
  broken.deposits[1].objectId = broken.deposits[0].objectId
  assert.throws(() => readWorld(broken), /идентификаторы/)
})

test('Worker protocol validates revisions and transfers only a patch after batch', () => {
  const run = createWorkerEngine()
  const initial = run({ type: 'create', requestId: 1, seed: 42, kind: 'island' })
  assert.equal(initial.type, 'snapshot')
  assert.equal(transferable(initial).length, 9)
  const patch = run({ type: 'batch', requestId: 2, expectedRevision: 0, steps: 4, commands: [
    { type: 'terrain', points: [tile(4,4)], surface: 3, radius: 0 },
    { type: 'spawn', species: 'human', at: tile(4,4), count: 4 },
  ] })
  assert.equal(patch.type, 'delta')
  assert.deepEqual([...patch.positions], [tile(4,4)])
  assert.deepEqual([...patch.terrain], [3])
  assert.equal(patch.population, 4)
  assert.equal(patch.tick, 4)
  assert.equal(transferable(patch).length, 3)
  assert.equal(run({ type: 'batch', requestId: 3, expectedRevision: 0, steps: 1, commands: [] }).type, 'error')
  assert.equal(run({ type: 'snapshot', requestId: 4 }).world.people.length, 4)
})

test('Windows gate rejects identifiable excluded platforms and tolerates missing hints', async () => {
  for (const agent of ['Android', 'iPad', 'Macintosh', 'X11; Linux x86_64', 'Windows NT 6.3', 'Windows Phone; Mobile']) {
    assert.equal(desktopEligible(agent), false)
  }
  assert.ok(desktopEligible('Windows NT 6.1'))
  assert.ok(desktopEligible('Windows NT 10.0'))
  assert.equal(desktopEligible('Windows NT 10.0', '13.0.0'), false)
  assert.equal(await platformAvailable({ userAgent: 'Windows NT 10.0', userAgentData: { platform: 'Linux' } }), false)
  assert.ok(await platformAvailable({ userAgent: 'Windows NT 10.0',
    userAgentData: { getHighEntropyValues: async () => { throw Error('unavailable') } } }))
})

test('motion, modified residents and removed residents reconstruct the canonical world', () => {
  const world = makeWorld(42, 'island')
  world.terrain.fill(3)
  settle(world, tile(32, 32), 8)
  const [runner, patient, deceased] = world.people
  runner.route = [runner.at + 2, runner.at + 1]
  const mirror = structuredClone(world)
  const delta = projectWorld(world)
  runner.at = runner.route.pop()
  patient.health = 71
  world.people = world.people.filter(person => person !== deceased)
  const moved = delta()
  assert.deepEqual([...moved.motion], [runner.id, runner.at, 1])
  assert.equal(moved.people.length, 1)
  applyWorldDelta(mirror, moved)
  assert.deepEqual(mirror, world)
  runner.route = [runner.at + 512]
  applyWorldDelta(mirror, delta())
  assert.deepEqual(mirror, world)
})
