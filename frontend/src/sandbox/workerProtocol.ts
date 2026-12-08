import { simulationSession, validCommand } from './commands.ts'
import type { Command } from './commands.ts'
import { makeWorld } from './world.ts'
import { readWorld, snapshot } from './storage.ts'
import type { GameEvent, MapKind, World } from './model.ts'

export type WorkerRequest = { requestId: number } & (
  | { type: 'create'; seed: number; kind: MapKind }
  | { type: 'load'; world: unknown }
  | { type: 'batch'; commands: Command[]; steps: number; expectedRevision: number }
  | { type: 'snapshot' }
)
type Header = { requestId: number; revision: number }
export type WorkerResponse = Header & (
  | { type: 'snapshot'; world: ReturnType<typeof snapshot> }
  | { type: 'delta'; tick: number; positions: Uint32Array; terrain: Uint8Array;
      population: number; events: GameEvent[]; results: ReturnType<ReturnType<typeof simulationSession>['dispatch']>[] }
  | { type: 'error'; reason: string }
)

export function createWorkerEngine() {
  let world: World | undefined
  let engine: ReturnType<typeof simulationSession> | undefined
  const edited = new Set<number>()

  return (input: unknown): WorkerResponse => {
    const request = input as WorkerRequest | undefined
    const id = typeof request?.requestId === 'number' && Number.isSafeInteger(request.requestId) ? request.requestId : 0
    const response = { requestId: id, revision: engine?.revision ?? 0 }
    const error = (reason: string): WorkerResponse => ({ ...response, type: 'error', reason })
    try {
      if (!id || !request) return error('Некорректный запрос Worker.')
      if (request.type === 'create' || request.type === 'load') {
        if (request.type === 'create' && (!Number.isInteger(request.seed) || request.seed < 0 ||
            request.seed >= 1_000_000 || !['archipelago', 'continents', 'island'].includes(request.kind))) {
          return error('Некорректные параметры генерации.')
        }
        world = request.type === 'create' ? makeWorld(request.seed, request.kind) : readWorld(request.world)
        engine = simulationSession(world, at => edited.add(at))
        edited.clear()
        return { requestId: id, revision: 0, type: 'snapshot', world: snapshot(world) }
      }
      if (!engine || !world) return error('Сначала загрузи мир.')
      if (request.type === 'snapshot') return { ...response, type: 'snapshot', world: snapshot(world) }
      if (request.type !== 'batch' || request.expectedRevision !== engine.revision ||
          !Number.isInteger(request.steps) || request.steps < 0 || request.steps > 32 ||
          !Array.isArray(request.commands) || request.commands.length > 32 || !request.commands.every(validCommand)) {
        return error('Неверная ревизия или пакет команд.')
      }
      const firstEvent = world.nextEventId
      const results = request.commands.map(command => engine!.dispatch(command))
      engine.advance(request.steps)
      const positions = Uint32Array.from(edited)
      const terrain = Uint8Array.from(positions, at => world!.terrain[at])
      edited.clear()
      return { requestId: id, type: 'delta', revision: engine.revision, tick: world.tick,
        positions, terrain, population: world.people.length, results, events: world.history.filter(e => e.id >= firstEvent) }
    } catch (failure) {
      return error(failure instanceof Error ? failure.message : 'Ошибка Worker.')
    }
  }
}

export function transferable(response: WorkerResponse): Transferable[] {
  if (response.type === 'snapshot') return [response.world.terrain.buffer as ArrayBuffer]
  if (response.type === 'delta') return [response.positions.buffer as ArrayBuffer, response.terrain.buffer as ArrayBuffer]
  return []
}
