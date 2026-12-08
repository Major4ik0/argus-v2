import type { GenerationSettings } from './landscape.ts'
import { makeWorldAsync } from './world.ts'
import type { MapKind, World } from './model.ts'
import type { WorkerRequest, WorkerResponse } from './workerProtocol.ts'

export async function generateWorld(seed: number | undefined, kind: MapKind, options: GenerationSettings, signal: AbortSignal, progress: (value: number) => void): Promise<World> {
  const selectedSeed = seed ?? Math.floor(Math.random() * 1_000_000)
  if (signal.aborted) throw new DOMException('Генерация прекращена.', 'AbortError')
  if (typeof Worker === 'undefined') return makeWorldAsync(selectedSeed, kind, options, signal, progress)
  let worker: Worker | undefined
  try {
    worker = new Worker(new URL('./simulation.worker.ts', import.meta.url), { type: 'module' })
    const current = worker
    return await new Promise<World>((resolve, reject) => {
      const finish = (error?: unknown, world?: World) => {
        clearTimeout(timeout)
        signal.removeEventListener('abort', abort)
        if (world) resolve(world)
        else reject(error)
      }
      const abort = () => finish(new DOMException('Генерация прекращена.', 'AbortError'))
      const timeout = setTimeout(() => finish(new Error('Worker не ответил.')), 20000)
      signal.addEventListener('abort', abort, { once: true })
      current.onerror = () => finish(new Error('Worker недоступен.'))
      current.onmessage = (event: MessageEvent<WorkerResponse>) => {
        const response = event.data
        if (response.requestId !== 1) return
        if (response.type === 'progress') progress(response.value)
        else if (response.type === 'snapshot') finish(undefined, response.world)
        else finish(new Error(response.type === 'error' ? response.reason : 'Неверный ответ Worker.'))
      }
      const request: WorkerRequest = { requestId: 1, type: 'generate', seed: selectedSeed, kind, options }
      current.postMessage(request)
    })
  } catch (error) {
    if (signal.aborted) throw error
    return makeWorldAsync(selectedSeed, kind, options, signal, progress)
  } finally { worker?.terminate() }
}
