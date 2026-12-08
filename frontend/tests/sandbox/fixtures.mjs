import { makeWorld, settle, size } from '../../src/sandbox/world.ts'
import { newBuilding } from '../../src/sandbox/industry.ts'
import { identify } from '../../src/sandbox/entities.ts'

export const tile = (x, y) => y * size + x

export function seaWorld() {
  const world = makeWorld(42, 'island')
  world.terrain.fill(0)
  world.animals = []
  world.deposits = []
  world.laws = { weather: false, regrowth: false }
  for (const [left, right] of [[95, 127], [182, 210]]) {
    for (let y = 230; y <= 270; y++) {
      for (let x = left; x <= right; x++) world.terrain[tile(x, y)] = 3
    }
  }
  return world
}

export function portWorld() {
  const world = seaWorld()
  const home = settle(world, tile(120, 250), 8)
  const port = identify(world, newBuilding(tile(127, 250), home.id, 'port', 0))
  world.houses.push(port)
  home.food = 80
  home.wood = 40
  return { world, home, port }
}
