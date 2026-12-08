import assert from 'node:assert/strict'
import { test } from 'node:test'
import { islandScenario, verify } from './simulation.mjs'
import { makeWorld, settle, stepWorld } from '../../src/sandbox/world.ts'
import { setStance, stepDiplomacy } from '../../src/sandbox/diplomacy.ts'
import { cast, stepEcology } from '../../src/sandbox/ecology.ts'
import { chooseTradition, teach, hasExpertise, isAdult, ticksPerYear } from '../../src/sandbox/society.ts'
import { newBuilding } from '../../src/sandbox/industry.ts'
import { snapshot } from '../../src/sandbox/storage.ts'
import { seaWorld, tile } from './fixtures.mjs'

test('audit smoke: seed reproduces the iron economy and invariants across ticks', () => {
  assert.deepEqual(snapshot(islandScenario()), snapshot(islandScenario()))
})

test('audit smoke: border war, conquest and truce', () => {
  const w = seaWorld()
  const a = settle(w, tile(96, 250), 8)
  const b = settle(w, tile(126, 250), 4)
  a.food = 72
  b.food = 16
  setStance(w, a.state, b.state, 'war', 'Тест')
  for (let i = 0; i < 180; i++) { w.tick++; stepDiplomacy(w) }
  assert.equal(b.state, a.state)
  assert.ok(w.events.some(line => line.includes('после осады')))
  verify(w)
})

test('audit smoke: disease, cure, earthquake, families, adulthood and tradition', () => {
  const w = makeWorld(42, 'island')
  const at = tile(213, 250)
  const village = settle(w, at)
  w.laws.weather = false
  for (const person of w.people) { person.trait = 'artisan'; person.at = at }
  assert.ok(cast(w, 'fever', at, 2, () => {}))
  w.tick = 8
  stepEcology(w, () => {})
  assert.ok(w.people[0].health < 100)
  assert.ok(cast(w, 'heal', at, 2, () => {}))
  assert.equal(w.people[0].health, 100)
  const house = newBuilding(at + 1, village.id, 'house', 0)
  house.level = 3
  w.terrain[at + 1] = 3
  w.houses.push(house)
  village.food = 65
  chooseTradition(w, village, 'land')
  teach(w, village, 'land', 24)
  assert.ok(hasExpertise(village, 'land'))
  for (let i = 0; i < 160; i++) stepWorld(w, () => {})
  const child = w.people.find(p => p.parents.length === 2)
  assert.ok(child)
  assert.ok(!isAdult(w, child))
  w.tick = child.born + 12 * ticksPerYear
  assert.ok(isAdult(w, child))
  cast(w, 'quake', at + 1, 2, () => {})
  assert.ok(!w.houses.includes(house))
  verify(w)
})

test('multi-year run keeps references and remains encodable', () => {
  const world = makeWorld(42, 'island')
  settle(world, tile(213, 250))
  for (let tick = 0; tick < 25_200; tick++) {
    stepWorld(world, () => {})
    if (tick % 720 === 0) verify(world)
  }
  verify(world)
})
