import { createWorkerEngine, transferable } from './workerProtocol.ts'
import type { WorkerResponse } from './workerProtocol.ts'

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<unknown>) => void) | null
  postMessage: (response: WorkerResponse, buffers: Transferable[]) => void
}
const handle = createWorkerEngine()
scope.onmessage = event => {
  const response = handle(event.data)
  scope.postMessage(response, transferable(response))
}
