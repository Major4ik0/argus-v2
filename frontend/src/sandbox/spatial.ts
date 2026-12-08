import { size } from './navigation.ts'
import type { World } from './model.ts'

const bucketSize = 16
const row = size / bucketSize

export class SpatialGrid<T> {
  private buckets = new Map<number, { item: T; at: number; order: number }[]>()
  private order = 0

  add(item: T, at: number) {
    const key = (at % size / bucketSize | 0) + (at / size / bucketSize | 0) * row
    const list = this.buckets.get(key) ?? []
    list.push({ item, at, order: this.order++ })
    this.buckets.set(key, list)
  }

  within(at: number, radius: number) {
    const cx = at % size, cy = at / size | 0
    const left = Math.max(0, Math.floor((cx - radius) / bucketSize))
    const right = Math.min(row - 1, Math.floor((cx + radius) / bucketSize))
    const top = Math.max(0, Math.floor((cy - radius) / bucketSize))
    const bottom = Math.min(row - 1, Math.floor((cy + radius) / bucketSize))
    const matches = []
    const r2 = radius * radius
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        for (const entry of this.buckets.get(y * row + x) ?? []) {
          const dx = entry.at % size - cx, dy = (entry.at / size | 0) - cy
          if (dx * dx + dy * dy <= r2) matches.push(entry)
        }
      }
    }
    return matches.sort((a, b) => a.order - b.order).map(entry => entry.item)
  }

  nearest(at: number, radius: number, position: (item: T) => number) {
    let best: T | undefined
    let bestDistance = Infinity
    for (const item of this.within(at, radius)) {
      const tile = position(item)
      const dx = tile % size - at % size, dy = (tile / size | 0) - (at / size | 0)
      const squared = dx * dx + dy * dy
      if (squared < bestDistance) { best = item; bestDistance = squared }
    }
    return best
  }
}

export function spatialGrid<T>(items: readonly T[], position: (item: T) => number) {
  const grid = new SpatialGrid<T>()
  for (const item of items) grid.add(item, position(item))
  return grid
}

export function groupedByVillage<T extends { village: number }>(items: readonly T[]) {
  const groups = new Map<number, T[]>()
  for (const item of items) {
    const group = groups.get(item.village) ?? []
    group.push(item)
    groups.set(item.village, group)
  }
  return groups
}

const depositCache = new WeakMap<World, { items: World['deposits']; grid: SpatialGrid<World['deposits'][number]> }>()
export function indexDeposits(world: World) {
  const found = depositCache.get(world)
  if (found?.items === world.deposits) return found.grid
  const grid = spatialGrid(world.deposits, d => d.at)
  depositCache.set(world, { items: world.deposits, grid })
  return grid
}
