import { makeWorldAsync } from './world.ts'
import { saveVersion } from './storage.ts'
import { createWorkerEngine, transferable, validGeneration } from './workerProtocol.ts'
import type { WorkerRequest, WorkerResponse } from './workerProtocol.ts'
import { openStorage, SaveConflict, worldStore } from './worldStore.ts'

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null
  postMessage: (response: WorkerResponse, buffers: Transferable[]) => void
}
const handle = createWorkerEngine()

scope.onmessage = async ({ data }) => {
  if (data?.type === 'generate') {
    const header = { requestId: data.requestId, revision: 0 }
    const signal = new AbortController().signal
    try {
      if (!validGeneration(data)) throw new Error('Некорректные параметры генерации.')
      const world = await makeWorldAsync(data.seed, data.kind, data.options, signal, value =>
        scope.postMessage({ ...header, type: 'progress', value }, []))
      const answer = { ...header, type: 'snapshot' as const, world: { ...world, version: saveVersion } }
      scope.postMessage(answer, transferable(answer))
    } catch (error) {
      scope.postMessage({ ...header, type: 'error', reason: error instanceof Error ? error.message : String(error) }, [])
    }
    return
  }
  if (data?.type === 'persist') {
    const started = performance.now()
    const result = handle({ type: 'snapshot', requestId: data.requestId })
    if (result.type !== 'snapshot') { scope.postMessage(result, []); return }
    const header = { requestId: result.requestId, revision: result.revision }
    let db: IDBDatabase | undefined
    try {
      db = await openStorage()
      const info = await worldStore(db).write(data.id, data.storageRevision, result.world)
      scope.postMessage({ ...header, type: 'saved', info, duration: performance.now() - started }, [])
    } catch (error) {
      const code = error instanceof SaveConflict ? 'conflict' : error instanceof DOMException ? error.name : undefined
      scope.postMessage({ ...header, type: 'error', reason: error instanceof Error ? error.message : String(error), code }, [])
    } finally { db?.close() }
    return
  }
  const response = handle(data)
  scope.postMessage(response, transferable(response))
}
