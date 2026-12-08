import { createWorkerEngine, transferable } from './workerProtocol.ts'
import type { WorkerRequest, WorkerResponse } from './workerProtocol.ts'
import { openStorage, SaveConflict, worldStore } from './worldStore.ts'

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null
  postMessage: (response: WorkerResponse, buffers: Transferable[]) => void
}
const handle = createWorkerEngine()

scope.onmessage = async ({ data }) => {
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
