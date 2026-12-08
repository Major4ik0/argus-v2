export const size = 512
export const cells = size * size

export type SearchResult =
  | { status: 'found'; at: number; from: number; route: number[] }
  | { status: 'unreachable' | 'budget_exhausted' }

type Search = {
  size?: number
  starts: readonly number[]
  passable: (at: number) => boolean
  goal: (at: number, distance: number) => boolean
  radius: number
  budget: number
  lowerBound?: (at: number) => number
}

export function neighbors(at: number, width = size) {
  const x = at % width
  const points = []
  if (x > 0) points.push(at - 1)
  if (x < width - 1) points.push(at + 1)
  if (at >= width) points.push(at - width)
  if (at < width * width - width) points.push(at + width)
  return points
}

export function manhattan(a: number, b: number, width = size) {
  return Math.abs(a % width - b % width) + Math.abs((a / width | 0) - (b / width | 0))
}

// A single synchronous workspace is shared across searches. No callback starts another search.
let workspace: { seen: Uint32Array; queue: Int32Array; parent: Int32Array; depth: Uint16Array } | undefined
let generation = 0

export function searchGrid({ starts, passable, goal, radius, budget, lowerBound, size: width = size }: Search): SearchResult {
  const count = width * width
  if (!workspace || workspace.seen.length < count) workspace = {
    seen: new Uint32Array(count), queue: new Int32Array(count),
    parent: new Int32Array(count), depth: new Uint16Array(count),
  }
  const { seen, queue, parent, depth } = workspace
  generation = (generation + 1) >>> 0
  if (generation === 0) { seen.fill(0); generation = 1 }
  let tail = 0
  for (const at of starts) {
    if (at < 0 || at >= count || seen[at] === generation || !passable(at) ||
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
      if ((direction === 0 && at % width === 0) || (direction === 1 && at % width === width - 1) ||
          (direction === 2 && at < width) || (direction === 3 && at >= count - width)) continue
      const next = at + (direction === 0 ? -1 : direction === 1 ? 1 : direction === 2 ? -width : width)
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
