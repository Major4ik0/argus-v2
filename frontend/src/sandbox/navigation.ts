export const size = 512
export const cells = size * size

export type SearchResult =
  | { status: 'found'; at: number; from: number; route: number[] }
  | { status: 'unreachable' | 'budget_exhausted' }

type Search = {
  starts: readonly number[]
  passable: (at: number) => boolean
  goal: (at: number, distance: number) => boolean
  radius: number
  budget: number
  lowerBound?: (at: number) => number
}

export function neighbors(at: number) {
  const x = at % size
  const points = []
  if (x > 0) points.push(at - 1)
  if (x < size - 1) points.push(at + 1)
  if (at >= size) points.push(at - size)
  if (at < cells - size) points.push(at + size)
  return points
}

export function manhattan(a: number, b: number) {
  return Math.abs(a % size - b % size) + Math.abs((a / size | 0) - (b / size | 0))
}

// A single synchronous workspace is shared across searches. No callback starts another search.
let workspace: { seen: Uint32Array; queue: Int32Array; parent: Int32Array; depth: Uint16Array } | undefined
let generation = 0

export function searchGrid({ starts, passable, goal, radius, budget, lowerBound }: Search): SearchResult {
  const { seen, queue, parent, depth } = workspace ??= {
    seen: new Uint32Array(cells), queue: new Int32Array(cells),
    parent: new Int32Array(cells), depth: new Uint16Array(cells),
  }
  generation = (generation + 1) >>> 0
  if (generation === 0) { seen.fill(0); generation = 1 }
  let tail = 0
  for (const at of starts) {
    if (at < 0 || at >= cells || seen[at] === generation || !passable(at) ||
        (lowerBound && lowerBound(at) > radius)) continue
    seen[at] = generation
    parent[at] = -1
    queue[tail] = at
    depth[tail++] = 0
  }

  for (let head = 0; head < tail; head++) {
    if (head >= budget) return { status: 'budget_exhausted' }
    const at = queue[head]
    const distance = depth[head]
    if (goal(at, distance)) {
      const route: number[] = []
      let from = at
      for (; parent[from] !== -1; from = parent[from]) route.push(from)
      return { status: 'found', at, from, route }
    }
    if (distance >= radius) continue

    // Visit four neighbors in the established left, right, up, down order without allocating arrays.
    for (let direction = 0; direction < 4; direction++) {
      if ((direction === 0 && at % size === 0) || (direction === 1 && at % size === size - 1) ||
          (direction === 2 && at < size) || (direction === 3 && at >= cells - size)) continue
      const next = at + offsets[direction]
      if (seen[next] === generation || !passable(next) ||
          (lowerBound && distance + 1 + lowerBound(next) > radius)) continue
      seen[next] = generation
      parent[next] = at
      queue[tail] = next
      depth[tail++] = distance + 1
    }
  }
  return { status: 'unreachable' }
}
const offsets = [-1, 1, -size, size]
