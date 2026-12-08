import { size } from './navigation.ts'
import type { World } from './model.ts'

const bucketSize = 16

export class SpatialGrid<T> {
  private buckets = new Map<number, { item: T; at: number; order: number }[]>()
  private order = 0
  private row: number
  private width: number

  constructor(width = size) { this.width = width; this.row = width / bucketSize }

  add(item: T, at: number) {
    const key = (at % this.width / bucketSize | 0) + (at / this.width / bucketSize | 0) * this.row
    const list = this.buckets.get(key) ?? []
    list.push({ item, at, order: this.order++ })
    this.buckets.set(key, list)
  }

  private visit(at: number, radius: number, accept: (entry: { item: T; at: number; order: number }, squared: number) => void) {
    const cx = at % this.width, cy = at / this.width | 0
    const left = Math.max(0, Math.floor((cx - radius) / bucketSize))
    const right = Math.min(this.row - 1, Math.floor((cx + radius) / bucketSize))
    const top = Math.max(0, Math.floor((cy - radius) / bucketSize))
    const bottom = Math.min(this.row - 1, Math.floor((cy + radius) / bucketSize))
    const r2 = radius * radius
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const bucket = this.buckets.get(y * this.row + x)
        if (!bucket) continue
        for (const entry of bucket) {
          const dx = entry.at % this.width - cx, dy = (entry.at / this.width | 0) - cy
          const squared = dx * dx + dy * dy
          if (squared <= r2) accept(entry, squared)
        }
      }
    }
  }

  within(at: number, radius: number) {
    const matches: { item: T; order: number }[] = []
    this.visit(at, radius, entry => matches.push(entry))
    return matches.sort((a, b) => a.order - b.order).map(entry => entry.item)
  }

  nearest(at: number, radius: number) {
    let best: T | undefined, bestDistance = Infinity, order = Infinity
    this.visit(at, radius, (entry, squared) => {
      if (squared < bestDistance || (squared === bestDistance && entry.order < order)) {
        best = entry.item
        bestDistance = squared
        order = entry.order
      }
    })
    return best
  }
}

export function spatialGrid<T>(items: readonly T[], position: (item: T) => number, width = size) {
  const grid = new SpatialGrid<T>(width)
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

type DepositIndex = {
  items: World['deposits']
  grid: SpatialGrid<World['deposits'][number]>
  byTile: Map<number, World['deposits'][number]>
}
const depositCache = new WeakMap<World, DepositIndex>()
function depositIndex(world: World) {
  const found = depositCache.get(world)
  if (found?.items === world.deposits) return found
  const created = {
    items: world.deposits, grid: spatialGrid(world.deposits, d => d.at, world.size),
    byTile: new Map(world.deposits.map(deposit => [deposit.at, deposit])),
  }
  depositCache.set(world, created)
  return created
}

export const depositAt = (world: World, at: number | null) => at === null ? undefined : depositIndex(world).byTile.get(at)
export const indexDeposits = (world: World) => depositIndex(world).grid
