import assert from 'node:assert/strict'
import { test } from 'node:test'
import { paint, settle } from '../../src/sandbox/world.ts'
import { newBuilding } from '../../src/sandbox/industry.ts'
import { stepSailing } from '../../src/sandbox/sailing.ts'
import { readWorld, snapshot } from '../../src/sandbox/storage.ts'
import { portWorld, seaWorld, tile } from './fixtures.mjs'

function sail(world, ticks, stop = () => false) {
  for (let i = 0; i < ticks && !stop(); i++) { world.tick++; stepSailing(world) }
}

test('voyages progress, detour after editing and complete once after restore', () => {
  const { world, home } = portWorld()
  sail(world, 8)
  assert.equal(world.ships[0].status, 'PLANNED')
  sail(world, 2)
  assert.equal(world.ships[0].status, 'DEPARTED')
  sail(world, 4)
  const ship = world.ships[0]
  assert.equal(ship.status, 'IN_TRANSIT')
  const blocked = ship.route.at(-1)
  paint(world, blocked % 512, blocked / 512 | 0, 0, 3, () => {})
  assert.ok(ship.replan)
  const restored = readWorld(snapshot(world))
  sail(restored, 220, () => restored.voyages.some(entry => entry.status === 'COMPLETED'))
  assert.equal(restored.voyages[0].status, 'COMPLETED')
  assert.equal(restored.villages.length, 2)
  assert.equal(restored.villages[1].state, home.state)
  assert.equal(restored.people.length, 8)
  assert.ok(restored.villages[1].food < 16)
  assert.equal(restored.villages[1].wood, 8)
  assert.deepEqual(restored, readWorld(snapshot(restored)))
})

test('destroying the departure port refunds only unspent supplies and keeps every settler', () => {
  const { world, home, port } = portWorld()
  sail(world, 70)
  const spent = 16 - world.ships[0].food
  assert.ok(spent > 0)
  paint(world, port.at % 512, port.at / 512 | 0, 0, 0, () => {})
  const loaded = readWorld(snapshot(world))
  sail(loaded, 2)
  assert.equal(loaded.ships.length, 0)
  assert.equal(loaded.voyages[0].status, 'CANCELLED')
  assert.match(loaded.voyages[0].reason, /порт отправления/i)
  assert.equal(loaded.villages[0].food, 80 - spent)
  assert.equal(loaded.villages[0].wood, 40)
  assert.equal(loaded.people.length, 8)
  assert.equal(home.food, 64)
})

test('blocked landing initiates return, a beached hull is lost without duplicating people or supplies', () => {
  const { world, home } = portWorld()
  sail(world, 20)
  const ship = world.ships[0]
  const end = ship.destination
  paint(world, end % 512, end / 512 | 0, 0, 0, () => {})
  sail(world, 180, () => world.voyages.length > 0)
  assert.equal(world.voyages[0].status, 'CANCELLED')
  assert.equal(world.people.length, 8)
  const other = portWorld()
  sail(other.world, 16)
  const at = other.world.ships[0].at
  paint(other.world, at % 512, at / 512 | 0, 0, 3, () => {})
  sail(other.world, 2)
  assert.equal(other.world.voyages[0].status, 'LOST')
  assert.equal(other.world.people.length, 8)
  assert.equal(other.home.wood, 32)
  assert.ok(home.food <= 80)
})

test('fishing and trade still deliver to the correct settlements', () => {
  const world = seaWorld()
  const first = settle(world, tile(120, 250)), second = settle(world, tile(192, 250))
  world.houses.push(newBuilding(tile(127, 250), first.id, 'port', 0),
    newBuilding(tile(182, 250), second.id, 'port', 0))
  sail(world, 44)
  assert.ok(world.events.some(event => event.includes('рыбу')))
  first.food = 70
  second.food = 12
  second.ore = 9
  sail(world, 220)
  assert.ok(first.ore > 0 && second.ore < 9)
  assert.ok(world.events.some(event => event.includes('через порт')))
})

test('shoreline survey continues at the same tick after a simulated reload', () => {
  const { world } = portWorld()
  for (let y = 185; y < 320; y++) {
    for (let x = 70; x <= 127; x++) world.terrain[tile(x, y)] = 3
  }
  sail(world, 8)
  assert.equal(world.seaSurvey.processed, 4096)
  const fresh = readWorld(snapshot(world))
  sail(world, 160)
  sail(fresh, 160)
  assert.deepEqual(snapshot(fresh), snapshot(world))
})
