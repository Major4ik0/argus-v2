import { snapshot } from './storage.ts'
import { SaveConflict } from './worldStore.ts'
import type { WorldInfo, WorldStore } from './worldStore.ts'
import type { World } from './world.ts'

export function saveController(
  store: Pick<WorldStore, 'write'>,
  initial: WorldInfo,
  world: World,
  notice: (error?: unknown) => void,
  persist = (current: WorldInfo) => store.write(current.id, current.revision, snapshot(world)),
) {
  let info = initial
  let revision = 0
  let saved = 0
  let running: Promise<boolean> | undefined
  let conflict = false

  async function drain() {
    try {
      while (saved < revision) {
        const writing = revision
        info = await persist(info)
        saved = writing
      }
      notice()
      return true
    } catch (error) {
      conflict = error instanceof SaveConflict
      notice(error)
      return false
    }
  }

  return {
    get info() { return info },
    get dirty() { return saved < revision },
    get conflict() { return conflict },
    change() { revision++ },
    flush() {
      if (conflict) return Promise.resolve(false)
      if (running) return running
      if (saved === revision) return Promise.resolve(true)
      running = drain().finally(() => { running = undefined })
      return running
    },
  }
}
