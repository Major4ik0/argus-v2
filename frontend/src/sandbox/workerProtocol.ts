import { layerKeys, mapKinds, validSettings } from './landscape.ts'
import type { GenerationSettings } from './landscape.ts'
import { simulationSession, validCommand } from './commands.ts'
import type { Command } from './commands.ts'
import { simulationClock } from './clock.ts'
import { projectWorld } from './worldDelta.ts'
import type { WorldDelta } from './worldDelta.ts'
import type { WorldInfo } from './worldStore.ts'
import { makeWorld } from './world.ts'
import { readWorld, snapshot } from './storage.ts'
import type { GameEvent, MapKind, World } from './model.ts'

export type WorkerRequest = { requestId: number } & (
  | { type: 'generate'; seed: number; kind: MapKind; options: GenerationSettings }
  | { type: 'create'; seed: number; kind: MapKind }
  | { type: 'load'; world: unknown; ackOnly?: boolean }
  | { type: 'batch'; commands: Command[]; steps: number; expectedRevision: number; pulse?: { now: number; running: boolean; reset: boolean } }
  | { type: 'snapshot' }
  | { type: 'persist'; id: string; storageRevision: number }
)
type Header = { requestId: number; revision: number }
export type WorkerResponse = Header & (
  | { type: 'ready' }
  | { type: 'progress'; value: number }
  | { type: 'snapshot'; world: ReturnType<typeof snapshot> }
  | { type: 'delta'; tick: number; positions: Uint32Array; terrain: Uint8Array; layers: Uint8Array;
      population: number; changes: WorldDelta; events: GameEvent[]; results: ReturnType<ReturnType<typeof simulationSession>['dispatch']>[] }
  | { type: 'saved'; info: WorldInfo; duration: number }
  | { type: 'error'; reason: string; code?: string }
)

export function createWorkerEngine() {
  let world: World | undefined
  let engine: ReturnType<typeof simulationSession> | undefined
  const edited = new Set<number>()
  let collect: ReturnType<typeof projectWorld>
  const clock = simulationClock()
  const empty: WorldDelta = { fields: {}, people: [], motion: new Float64Array(), removed: [], deposits: [], removedDeposits: [] }

  return (input: unknown): WorkerResponse => {
    const request = input as WorkerRequest | undefined
    const id = typeof request?.requestId === 'number' && Number.isSafeInteger(request.requestId) ? request.requestId : 0
    const response = { requestId: id, revision: engine?.revision ?? 0 }
    const error = (reason: string): WorkerResponse => ({ ...response, type: 'error', reason })
    try {
      if (!id || !request) return error('Некорректный запрос Worker.')
      if (request.type === 'create' || request.type === 'load') {
        if (request.type === 'create' && (!Number.isInteger(request.seed) || request.seed < 0 ||
            request.seed >= 1_000_000 || !Object.hasOwn(mapKinds, request.kind))) {
          return error('Некорректные параметры генерации.')
        }
        world = request.type === 'create' ? makeWorld(request.seed, request.kind) : readWorld(request.world)
        engine = simulationSession(world, at => edited.add(at))
        collect = projectWorld(world)
        clock.reset()
        edited.clear()
        if (request.type === 'load' && request.ackOnly) return { requestId: id, revision: 0, type: 'ready' }
        return { requestId: id, revision: 0, type: 'snapshot', world: snapshot(world) }
      }
      if (!engine || !world) return error('Сначала загрузи мир.')
      if (request.type === 'snapshot') return { ...response, type: 'snapshot', world: snapshot(world) }
      if (request.type !== 'batch' || request.expectedRevision !== engine.revision ||
          !Number.isInteger(request.steps) || request.steps < 0 || request.steps > 32 ||
          !Array.isArray(request.commands) || request.commands.length > 32 || !request.commands.every(command => validCommand(command, world!.size)) ||
          (request.pulse !== undefined && (!request.pulse || !Number.isFinite(request.pulse.now) ||
            typeof request.pulse.running !== 'boolean' || typeof request.pulse.reset !== 'boolean'))) {
        return error('Неверная ревизия или пакет команд.')
      }
      const firstEvent = world.nextEventId
      const results = request.commands.map(command => engine!.dispatch(command))
      if (request.commands.some(command => command.type === 'pause' || command.type === 'speed' || command.type === 'resume')) clock.reset()
      const pulse = request.pulse
      if (pulse?.reset) clock.reset()
      if (pulse?.running) engine.advance(clock.frame(pulse.now, engine.speed))
      else if (pulse) clock.reset()
      else engine.advance(request.steps)
      const positions = Uint32Array.from(edited)
      const terrain = Uint8Array.from(positions, at => world!.terrain[at])
      const layers = new Uint8Array(positions.length * layerKeys.length)
      for (let i = 0; i < positions.length; i++) {
        for (let j = 0; j < layerKeys.length; j++) layers[i * layerKeys.length + j] = world.layers[layerKeys[j]][positions[i]]
      }
      edited.clear()
      return { requestId: id, type: 'delta', revision: engine.revision, tick: world.tick,
        positions, terrain, layers, population: world.people.length, changes: engine.revision !== response.revision ? collect() : empty, results, events: world.history.filter(e => e.id >= firstEvent) }
    } catch (failure) {
      return error(failure instanceof Error ? failure.message : 'Ошибка Worker.')
    }
  }
}

export function transferable(response: WorkerResponse): Transferable[] {
  if (response.type === 'snapshot') return [response.world.terrain.buffer as ArrayBuffer, ...layerKeys.map(key => response.world.layers[key].buffer as ArrayBuffer)]
  if (response.type === 'delta') return [response.positions.buffer as ArrayBuffer, response.terrain.buffer as ArrayBuffer, response.layers.buffer as ArrayBuffer,
    ...(response.changes.motion.length ? [response.changes.motion.buffer as ArrayBuffer] : [])]
  return []
}

export function validGeneration(request: Extract<WorkerRequest, { type: 'generate' }>) {
  return Number.isInteger(request.seed) && request.seed >= 0 && request.seed < 1_000_000 &&
    Object.hasOwn(mapKinds, request.kind) && validSettings(request.options)
}
