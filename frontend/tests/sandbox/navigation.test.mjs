import assert from 'node:assert/strict'
import { test } from 'node:test'
import { paint, searchLand, settle, stepWorld } from '../../src/sandbox/world.ts'
import { searchWater } from '../../src/sandbox/sailing.ts'
import { seaWorld, tile } from './fixtures.mjs'

test('land radius 55 covers a goal 50 tiles away and reports budget separately', () => {
  const world = seaWorld()
  world.terrain.fill(3)
  const target = tile(306, 256)
  assert.equal(searchLand(world, tile(256, 256), 55, at => at === target).route.length, 50)
  assert.equal(searchLand(world, tile(256, 256), 55, at => at === target, 8).status, 'budget_exhausted')
  for (const point of [target - 1, target + 1, target - 512, target + 512]) world.terrain[point] = 0
  assert.equal(searchLand(world, tile(256, 256), 55, at => at === target).status, 'unreachable')
})

test('wall detour and in-flight land replanning', () => {
  const world = seaWorld()
  const start = tile(111, 250), target = tile(125, 250)
  const town = settle(world, start, 1)
  const person = world.people[0]
  person.job = 'food'
  person.work = target
  person.route = searchLand(world, start, 55, at => at === target).route
  for (let y = 235; y < 267; y++) paint(world, 112, y, 0, 0, () => {})
  const detour = searchLand(world, start, 55, at => at === target)
  assert.equal(detour.status, 'found')
  assert.ok(detour.route.length > 40)
  const startFood = town.food
  for (let i = 0; i < detour.route.length; i++) stepWorld(world, () => {})
  assert.ok(person.at !== start)
  assert.ok(person.route.every(at => world.terrain[at] >= 2))
  assert.ok(town.food <= startFood)
})

test('known sea goal over 175 tiles uses a directed bound, on full open ocean', () => {
  const world = seaWorld()
  world.terrain.fill(0)
  const target = tile(438, 245)
  const from = tile(256, 245)
  const path = searchWater(world, [from], at => at === target, 192, 24_000, [target])
  assert.equal(path.status, 'found')
  assert.equal(path.route.length, 182)
  assert.equal(searchWater(world, [from], at => at === target, 192, 24_000).status, 'budget_exhausted')
  assert.equal(searchWater(world, [from], at => at === target, 192, 1, [target]).status, 'budget_exhausted')
})
