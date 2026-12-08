import { layerKeys } from './landscape.ts'
import { prepareSailing } from './sailing.ts'
import { simulationClock } from './clock.ts'
import { simulationSession, validCommand } from './commands.ts'
import type { Command } from './commands.ts'
import { recentHistoryLimit } from './events.ts'
import type { World } from './model.ts'
import { applyWorldDelta } from './worldDelta.ts'
import { SaveConflict } from './worldStore.ts'
import type { WorldInfo, WorldStore } from './worldStore.ts'
import { saveVersion, snapshot } from './storage.ts'
import type { WorkerRequest, WorkerResponse } from './workerProtocol.ts'

type Request = WorkerRequest extends infer T ? T extends WorkerRequest ? Omit<T, 'requestId'> : never : never
type CommandResult = ReturnType<ReturnType<typeof simulationSession>['dispatch']>

export function liveRuntime(world: World, mark: (at: number) => void, changed: () => void, notice: (message: string) => void, mode: (value: 'worker' | 'local') => void) {
  let worker: Worker | undefined
  let nextRequest = 0
  let revision = 0
  let requestedSpeed = 0
  let chosen: 1 | 2 | 4 | 16 = 1
  let local: ReturnType<typeof simulationSession> | undefined
  const localClock = simulationClock()
  let rejectPending: ((error: Error) => void) | undefined
  let stopped = false
  const lifetime = new AbortController()
  let pending: Promise<void> | undefined
  let saving = false
  let lastPulse = -Infinity
  let reset = true
  let storageQueue: Promise<unknown> = Promise.resolve()
  const commands: { command: Command; done: (result: CommandResult) => void }[] = []

  function close() {
    worker?.terminate()
    worker = undefined
    rejectPending?.(new Error('Worker завершил работу.'))
  }

  function fallback() {
    close()
    local ??= simulationSession(world, mark)
    local.dispatch({ type: 'speed', speed: chosen })
    if (!requestedSpeed) local.dispatch({ type: 'pause' })
    localClock.reset()
    mode('local')
    return prepareSailing(world, lifetime.signal)
  }

  function rpc(message: Request): Promise<WorkerResponse> {
    const current = worker
    if (!current) return Promise.reject(new Error('Worker недоступен.'))
    return new Promise((resolve, reject) => {
      const requestId = ++nextRequest
      const finish = (error?: Error, reply?: WorkerResponse) => {
        clearTimeout(timeout)
        rejectPending = undefined
        current.onmessage = null
        current.onerror = null
        current.onmessageerror = null
        if (reply) resolve(reply)
        else reject(error)
      }
      const timeout = setTimeout(() => finish(new Error('Истекло время ожидания Worker.')), 12000)
      rejectPending = finish
      current.onerror = () => finish(new Error('Worker недоступен.'))
      current.onmessageerror = () => finish(new Error('Некорректный ответ Worker.'))
      current.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
        if (data.requestId === requestId) finish(undefined, data)
      }
      try { current.postMessage({ ...message, requestId }) }
      catch { finish(new Error('Запрос Worker не отправлен.')) }
    })
  }

  let initialized = Promise.resolve()
  try {
    if (typeof Worker === 'undefined') initialized = fallback()
    else {
      worker = new Worker(new URL('./simulation.worker.ts', import.meta.url), { type: 'module' })
      initialized = rpc({ type: 'load', world: { ...world, version: saveVersion }, ackOnly: true }).then(result => {
        if (result.type !== 'ready') throw new Error('Worker не открыл мир.')
        mode('worker')
      }).catch(() => { if (!stopped) return fallback() })
    }
  } catch { initialized = fallback() }

  function process(now: number, running: boolean) {
    if (stopped || pending || saving) return
    if (!commands.length && (!running || !requestedSpeed || now - lastPulse < 24)) return
    lastPulse = now
    const batch = commands.splice(0, 32)
    const resetPulse = reset
    if (running) reset = false
    pending = (async () => {
      await initialized
      if (stopped) { batch.forEach(entry => entry.done({ ok: false, reason: 'Мир закрыт.' })); return }
      if (worker) {
        try {
          const reply = await rpc({ type: 'batch', commands: batch.map(entry => entry.command), steps: 0,
            expectedRevision: revision, ...(running ? { pulse: { now, running, reset: resetPulse } } : {}) })
          if (reply.type !== 'delta') throw new Error('Worker потерял ревизию.')
          const dirty = reply.revision !== revision
          revision = reply.revision
          world.tick = reply.tick
          for (let i = 0; i < reply.positions.length; i++) {
            const at = reply.positions[i]
            world.terrain[at] = reply.terrain[i]
            for (let j = 0; j < layerKeys.length; j++) world.layers[layerKeys[j]][at] = reply.layers[i * layerKeys.length + j]
            mark(at)
          }
          applyWorldDelta(world, reply.changes)
          if (reply.events.length) world.history = world.history.concat(reply.events).slice(-recentHistoryLimit)
          if (dirty) changed()
          batch.forEach((entry, i) => entry.done(reply.results[i]))
          return
        } catch {
          if (stopped) { batch.forEach(entry => entry.done({ ok: false, reason: 'Мир закрыт.' })); return }
          await fallback()
          notice('Фоновый движок недоступен. Включён совместимый режим.')
        }
      }
      if (!local) return
      let dirty = false
      for (const entry of batch) {
        const result = local.dispatch(entry.command)
        dirty ||= result.ok && result.changed
        entry.done(result)
      }
      const steps = running ? localClock.frame(now, local.speed) : 0
      if (steps) local.advance(steps)
      if (steps || dirty) changed()
    })().finally(() => { pending = undefined })
  }

  async function sync() {
    await initialized
    do {
      process(performance.now(), false)
      await pending
    } while (commands.length && !stopped && !saving)
  }

  function throughStorage<T>(task: () => Promise<T>) {
    const operation = storageQueue.then(async () => {
      await sync()
      saving = true
      try { return await task() }
      finally { saving = false }
    })
    storageQueue = operation.catch(() => {})
    return operation
  }

  return {
    get speed() { return requestedSpeed },
    frame(now: number, running: boolean) {
      if (!running) { reset = true; localClock.reset() }
      process(now, running)
    },
    dispatch(command: Command) {
      if (!validCommand(command, world.size)) return Promise.resolve<CommandResult>({ ok: false, reason: 'Недопустимая команда.' })
      if (command.type === 'speed') chosen = requestedSpeed = command.speed
      if (command.type === 'resume') requestedSpeed = chosen
      if (command.type === 'pause') requestedSpeed = 0
      return new Promise<CommandResult>(resolve => {
        commands.push({ command, done: resolve })
        process(performance.now(), false)
      })
    },
    sync,
    resetClock() { reset = true; localClock.reset() },
    capture() {
      return throughStorage(async () => {
        if (!worker) return snapshot(world)
        try {
          const reply = await rpc({ type: 'snapshot' })
          if (reply.type === 'snapshot') return reply.world
          throw new Error('Worker не сформировал снимок.')
        } catch {
          if (!stopped) await fallback()
          return snapshot(world)
        }
      })
    },
    persist(store: Pick<WorldStore, 'write'>, info: WorldInfo) {
      return throughStorage(async () => {
        if (!worker) return store.write(info.id, info.revision, snapshot(world))
        let response: WorkerResponse
        try { response = await rpc({ type: 'persist', id: info.id, storageRevision: info.revision }) }
        catch (error) {
          if (!stopped) await fallback()
          // The transaction may have committed; the next attempt checks the catalog revision.
          throw error
        }
        if (response.type === 'saved') return response.info
        if (response.type === 'error') {
          if (response.code === 'conflict') throw new SaveConflict()
          if (response.code) throw new DOMException(response.reason, response.code)
          throw new Error(response.reason)
        }
        throw new Error('Worker не подтвердил запись.')
      })
    },
    stop() {
      stopped = true
      lifetime.abort()
      close()
      for (const entry of commands.splice(0)) entry.done({ ok: false, reason: 'Мир закрыт.' })
    },
  }
}
