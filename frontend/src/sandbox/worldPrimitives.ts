import { trees } from './landscape.ts'
import { manhattan, searchGrid } from './navigation.ts'

import type { World } from './model.ts'

import { surfaces } from './registries.ts'

export { cells, neighbors, size } from './navigation.ts'

export { terrainNames } from './registries.ts'

export const stateColors = ['#efbf75', '#86cfbc', '#db92bf', '#98b4ef', '#db967c']

export const villageName = (id: number) => `Поселение №${id}`

export const stateName = (id: number) => `Союз №${id}`

export function shade(x: number, y: number, seed: number) {
  let n = Math.imul(x + seed, 374761393) + Math.imul(y, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

export function land(world: World, at: number) {
  return Boolean(surfaces[world.terrain[at] as keyof typeof surfaces]?.walkable)
}

export function searchLand(world: World, from: number, radius: number, match: (at: number) => boolean,
  budget = 1 + 2 * radius * (radius + 1), destination?: number) {
  return searchGrid({ size: world.size, starts: [from], passable: at => land(world, at), radius, goal: match, budget,
    lowerBound: destination === undefined ? undefined : at => manhattan(at, destination, world.size) })
}

export function reach(world: World, from: number, radius: number, match: (at: number) => boolean) {
  const result = searchLand(world, from, radius, match)
  return result.status === 'found' ? result : undefined
}

export function weather(world: World, x: number, y: number, radius: number, ignite: boolean) {
  const { size } = world
  const fire = new Set(world.fire)
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy > radius * radius || x + dx < 0 || x + dx >= size ||
          y + dy < 0 || y + dy >= size) continue
      const at = (y + dy) * size + x + dx
      if (!ignite) fire.delete(at)
      else if (fire.size < 512 && (trees(world, at) || world.houses.some(h => h.at === at))) fire.add(at)
    }
  }
  world.fire = [...fire]
}

export function separation(a: number, b: number, size = 512) {
  return Math.hypot(a % size - b % size, (a / size | 0) - (b / size | 0))
}
