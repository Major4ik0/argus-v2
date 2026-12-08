import { biomeAt, deposits, surfaceAt } from './registries.ts'
import type { Resource } from './registries.ts'
import { byte, canBuild, layerKeys, pruneFlow, sea, setSurface, underwater, water } from './landscape.ts'
import { neighbors } from './navigation.ts'
import { identify } from './entities.ts'
import { reconcile } from './reconcile.ts'
import { invalidateWater } from './sailing.ts'
import type { Deposit, World } from './model.ts'

export const editorTools = {
  raise: 'Поднять', lower: 'Понизить', hills: 'Холмы', mountains: 'Горы', land: 'Суша', water: 'Вода',
  river: 'Река', lake: 'Озеро', biome: 'Биом', forest: 'Посадить лес', clear: 'Убрать растительность',
  deposit: 'Месторождение', temperature: 'Температура', moisture: 'Влажность', fertility: 'Плодородие', surface: 'Поверхность',
} as const
export type EditorTool = keyof typeof editorTools
export const isEditorValue = (tool: EditorTool, value: number | Resource) =>
  tool === 'deposit' ? typeof value === 'string' && Object.hasOwn(deposits, value) :
    typeof value === 'number' && Number.isInteger(value) && value >= 0 &&
    (tool === 'biome' ? Boolean(biomeAt(value)) : tool === 'surface' ? Boolean(surfaceAt(value)) : value <= 255)
export type Edit = { tool: EditorTool; value: number | Resource; points: number[]; radius: number }
type Cell = { at: number; bytes: number[] }
type Change = { before: Cell[]; after: Cell[]; depositsBefore?: Deposit[]; depositsAfter?: Deposit[]; topology: boolean }

export function editorSession(world: World, mark: (at: number) => void) {
  const undo: Change[] = [], redo: Change[] = []
  const read = (at: number): Cell => ({ at, bytes: [world.terrain[at], ...layerKeys.map(key => world.layers[key][at])] })
  const clear = () => { undo.length = redo.length = 0 }
  function apply(change: Change, forward: boolean) {
    for (const { at, bytes } of forward ? change.after : change.before) {
      world.terrain[at] = bytes[0]
      layerKeys.forEach((key, index) => { world.layers[key][at] = bytes[index + 1] })
      mark(at)
    }
    const deposit = forward ? change.depositsAfter : change.depositsBefore
    if (deposit) world.deposits = structuredClone(deposit)
    if (change.topology) invalidateWater(world)
  }

  return {
    clear,
    move(forward: boolean) {
      const first = forward ? redo : undo
      const next = first.pop()
      if (!next) return false
      apply(next, forward)
      const other = forward ? undo : redo
      other.push(next)
      return true
    },
    edit({ tool, value, points, radius }: Edit, remember: boolean) {
      const { size, layers } = world
      const target = new Set<number>()
      for (const at of points) {
        const x = at % size, y = at / size | 0
        for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
          const cx = x + dx, cy = y + dy
          if (dx * dx + dy * dy <= radius * radius && cx >= 0 && cy >= 0 && cx < size && cy < size) target.add(cy * size + cx)
        }
      }
      const touch = new Set(target)
      if (['raise','lower','hills','mountains','land','water','river','lake','surface'].includes(tool)) {
        for (const at of target) for (const next of neighbors(at, size)) touch.add(next)
      }
      const before = new Map<number, Cell>()
      let topology = false
      const oldDeposits = tool === 'deposit' ? world.deposits : undefined
      const byTile = oldDeposits ? new Map(oldDeposits.map(d => [d.at, d])) : undefined
      const mines = oldDeposits ? new Set(world.houses.map(h => h.deposit)) : undefined
      for (const at of touch) before.set(at, read(at))
      for (const at of target) {
        const tile = surfaceAt(world.terrain[at])
        const oldTopology = `${tile.walkable}/${canBuild(world, at)}/${sea(world, at)}`
        const num = Number(value)
        switch (tool) {
          case 'surface': if (world.terrain[at] !== num) setSurface(world, at, num); break
          case 'land': setSurface(world, at, 3); break
          case 'hills': setSurface(world, at, 8); break
          case 'mountains': setSurface(world, at, 9); break
          case 'water': {
            if (tile.water === 'quench') setSurface(world, at, 5)
            else setSurface(world, at, 1)
            break
          }
          case 'river': case 'lake': {
            const height = layers.height[at]
            setSurface(world, at, 1, true)
            layers.height[at] = height
            layers.water[at] = tool === 'river' ? water.river : water.lake
            layers.moisture[at] = 255
            break
          }
          case 'raise': case 'lower': {
            const height = layers.height[at] = byte(layers.height[at] + (tool === 'raise' ? 8 : -8))
            const surface = height < 85 ? 0 : height < 110 ? 6 : height < 124 ? 1 :
              height < 132 ? 2 : height < 165 ? 3 : height < 195 ? 8 : 9
            if (world.terrain[at] !== surface) setSurface(world, at, surface, true)
            break
          }
          case 'biome': {
            if (underwater(world, at) !== (num === 15)) break
            layers.biome[at] = num
            layers.fertility[at] = biomeAt(num).fertility
            break
          }
          case 'forest':
            if (tile.growth) {
              if (!world.generation && world.terrain[at] === 3) setSurface(world, at, 4)
              else layers.vegetation[at] = 225
            }
            break
          case 'clear':
            if (world.terrain[at] === 4) setSurface(world, at, 3)
            layers.vegetation[at] = 0
            break
          case 'temperature': case 'moisture': case 'fertility': layers[tool][at] = num; break
          case 'deposit': {
            const kind = value as Resource
            const current = byTile?.get(at)
            if (mines?.has(at) || !byTile || current?.kind === kind ||
                !tile.deposits.includes(kind) || (!current && byTile.size >= 10000)) break
            byTile.set(at, identify(world, { at, kind, remaining: deposits[kind].stock, revealed: true }))
            break
          }
        }
        topology ||= oldTopology !== `${surfaceAt(world.terrain[at]).walkable}/${canBuild(world, at)}/${sea(world, at)}`
      }
      if (tool === 'river') for (const at of touch) {
        if (layers.water[at] !== water.river && layers.water[at] !== water.source) continue
        const lower = neighbors(at, size).filter(next => layers.water[next] && layers.height[next] < layers.height[at])
          .sort((a, b) => layers.height[a] - layers.height[b])[0]
        layers.flow[at] = lower === undefined ? 0 : lower === at - 1 ? 1 : lower === at + 1 ? 2 : lower < at ? 3 : 4
      }
      if (touch.size !== target.size || tool === 'river') for (const at of touch) pruneFlow(world, at)
      const depositsAfter = byTile && [...byTile.values()]
      const changedDeposits = depositsAfter && oldDeposits && (depositsAfter.length !== oldDeposits.length ||
        depositsAfter.some((d, index) => d !== oldDeposits[index]))
      if (changedDeposits) world.deposits = depositsAfter
      const after = [...touch].map(read).filter(cell => cell.bytes.some((byte, i) => byte !== before.get(cell.at)!.bytes[i]))
      if (!after.length && !changedDeposits) return false
      after.forEach(cell => mark(cell.at))
      if (changedDeposits) target.forEach(mark)

      const occupied = world.people.length || world.houses.length || world.animals.length || world.ships.length || world.campaigns.length
      if (topology) {
        invalidateWater(world)
        if (occupied) reconcile(world)
      }
      redo.length = 0
      if (!remember || (topology && occupied)) clear()
      else {
        undo.push({ before: after.map(cell => before.get(cell.at)!), after, topology,
          ...(changedDeposits ? { depositsBefore: structuredClone(oldDeposits), depositsAfter: structuredClone(depositsAfter) } : {}) })
        if (undo.length > 12) undo.shift()
      }
      return true
    },
  }
}

