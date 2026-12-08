import { layerKeys } from './landscape.ts'
import { archivedHistoryLimit } from './events.ts'
import { readWorld, snapshot } from './storage.ts'
import type { GameEvent, World } from './model.ts'

export const maxWorlds = 32
export const importLimit = 24_000_000
const legacyId = 'legacy-current'
const historyPageSize = 64
const pageOf = (id: number) => Math.floor((id - 1) / historyPageSize)
type EventPage = GameEvent[]
type Payload = ReturnType<typeof snapshot>
type Envelope = { payload: Payload; integrity: number }
type Snapshots = { current: Envelope; backup?: Envelope }

export type WorldInfo = {
  id: string
  name: string
  created: number
  updated: number
  seed: number
  tick: number
  version: number
  revision: number
  hasBackup: boolean
}

export class SaveConflict extends Error {
  constructor() { super('Мир изменён или удалён в другой вкладке. Открой актуальную версию либо сохрани свою как копию.') }
}

function nameFor(name: string) {
  const clean = name.trim()
  if (!clean || clean.length > 60) throw new Error('Название должно содержать от 1 до 60 символов.')
  return clean
}

export function integrity(payload: Payload) {
  let hash = 2166136261
  const { terrain, ...data } = payload
  if (!(terrain instanceof Uint8Array)) throw new Error('Некорректный рельеф снимка.')
  for (const tile of terrain) hash = Math.imul(hash ^ tile, 16777619)
  if (payload.version === 11) {
    for (const key of layerKeys) {
      const bytes = payload.layers?.[key]
      if (!(bytes instanceof Uint8Array)) throw new Error('Некорректный слой снимка.')
      for (let i = 0; i < bytes.length; i++) hash = Math.imul(hash ^ bytes[i], 16777619)
    }
  }
  const rest = JSON.stringify(data, payload.version === 11 ? (key, value) => key === 'layers' ? undefined : value : undefined)
  for (let i = 0; i < rest.length; i++) hash = Math.imul(hash ^ rest.charCodeAt(i), 16777619)
  return hash >>> 0
}

function envelope(payload: Payload): Envelope {
  return { payload, integrity: integrity(payload) }
}

function valid(entry: Envelope | undefined) {
  try { return Boolean(entry && integrity(entry.payload) === entry.integrity) }
  catch { return false }
}

function decode(entry: Envelope | undefined) {
  if (!entry || !valid(entry)) throw new Error('Контрольная сумма снимка не совпадает.')
  return readWorld(entry.payload)
}

function request<T>(req: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function transaction<T>(db: IDBDatabase, stores: string[], mode: IDBTransactionMode, run: (tx: IDBTransaction) => Promise<T>) {
  const tx = db.transaction(stores, mode)
  const done = new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error ?? new Error('Запись отменена.'))
  })
  // Install the rejection handler before awaiting any request.
  void done.catch(() => {})
  try {
    const result = await run(tx)
    await done
    return result
  } catch (error) {
    try { tx.abort() } catch { /* already closed */ }
    await done.catch(() => {})
    throw error
  }
}

export function openStorage() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('argus-living-islands', 4)
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains('worlds')) req.result.createObjectStore('worlds')
      if (!req.result.objectStoreNames.contains('catalog')) req.result.createObjectStore('catalog', { keyPath: 'id' })
      if (!req.result.objectStoreNames.contains('snapshots')) req.result.createObjectStore('snapshots')
      const old = req.result.objectStoreNames.contains('history') ? req.transaction!.objectStore('history') : undefined
      if (req.result.objectStoreNames.contains('historyPages')) return
      const pages = req.result.createObjectStore('historyPages')
      if (!old) return
      const cursor = old.openCursor()
      let key: [string, number] | undefined
      let entries: EventPage = []
      cursor.onsuccess = () => {
        const item = cursor.result
        const write = () => { if (key && entries.length) pages.put(entries, key) }
        if (!item) { write(); req.result.deleteObjectStore('history'); return }
        const [worldId, id] = item.key as [string, number]
        const page = pageOf(id)
        if (!key || key[0] !== worldId || key[1] !== page) {
          write()
          key = [worldId, page]
          entries = []
        }
        entries.push(item.value as GameEvent)
        item.continue()
      }
    }
    let blocked = false
    req.onsuccess = () => {
      const db = req.result
      if (blocked) { db.close(); return }
      db.onversionchange = () => db.close()
      resolve(db)
    }
    req.onerror = () => reject(req.error)
    req.onblocked = () => {
      blocked = true
      reject(new Error('Закрой старую вкладку игры, затем перезагрузи страницу.'))
    }
  })
}

export function worldStore(db: IDBDatabase) {
  const stores = ['catalog', 'snapshots', 'historyPages']
  type Tx = IDBTransaction

  const range = (id: string, from = 0, to = Number.MAX_SAFE_INTEGER) =>
    IDBKeyRange.bound([id, from], [id, to])

  async function archive(tx: Tx, id: string, payload: Payload) {
    const store = tx.objectStore('historyPages')
    const lastId = payload.nextEventId - 1
    const lower = Math.max(0, lastId - archivedHistoryLimit)
    const previous = await request(store.getAll(range(id))) as EventPage[]
    const next = new Map<number, Map<number, GameEvent>>()
    for (const entries of previous) {
      const kept = entries.filter(event => event.id > lower && event.id <= lastId)
      if (kept.length) next.set(pageOf(kept[0].id), new Map(kept.map(event => [event.id, event])))
    }
    for (const event of payload.history) {
      if (event.id <= lower) continue
      const key = pageOf(event.id)
      const entries = next.get(key) ?? new Map<number, GameEvent>()
      entries.set(event.id, event)
      next.set(key, entries)
    }
    const writes: Promise<unknown>[] = []
    const old = new Map(previous.map(entries => [pageOf(entries[0].id), entries]))
    for (const [page, events] of next) {
      const entries = [...events.values()].sort((a, b) => a.id - b.id)
      const before = old.get(page)
      if (!before || before.length !== entries.length || before.some((event, index) => event.id !== entries[index].id)) {
        writes.push(request(store.put(entries, [id, page])))
      }
      old.delete(page)
    }
    for (const page of old.keys()) writes.push(request(store.delete([id, page])))
    await Promise.all(writes)
  }

  async function hydrateHistory(tx: Tx, id: string, world: World) {
    if (world.history.length >= archivedHistoryLimit) return world
    const first = world.history[0]?.id ?? world.nextEventId
    const pages = await request(tx.objectStore('historyPages').getAll(range(id))) as EventPage[]
    const entries = pages.flat().filter(event => event.id < first && event.tick <= world.tick)
    if (!entries.length) return world
    try { return readWorld({ ...world, history: entries.concat(world.history).slice(-archivedHistoryLimit) }) }
    catch { return world }
  }

  function decodable(entry: Envelope | undefined) {
    try { decode(entry); return true }
    catch { return false }
  }

  async function createIn(tx: Tx, name: string, entry: Envelope, id: string) {
    const catalog = tx.objectStore('catalog')
    if (await request(catalog.count()) >= maxWorlds) throw new Error(`Лимит: ${maxWorlds} миров. Экспортируй и удали один из них.`)
    const { seed, tick, version } = entry.payload
    const now = Date.now()
    const info: WorldInfo = { id, name, created: now, updated: now, seed, tick, version, revision: 1, hasBackup: false }
    await request(catalog.add(info))
    await request(tx.objectStore('snapshots').add({ current: entry }, id))
    await archive(tx, id, entry.payload)
    return info
  }

  async function check(tx: Tx, id: string, revision: number) {
    const info: WorldInfo | undefined = await request(tx.objectStore('catalog').get(id))
    if (!info || info.revision !== revision) throw new SaveConflict()
    return info
  }

  return {
    close: () => db.close(),
    async migrate() {
      return transaction(db, [...stores, 'worlds'], 'readwrite', async tx => {
        if (await request(tx.objectStore('catalog').get(legacyId))) return
        const legacy: unknown = await request(tx.objectStore('worlds').get('current'))
        if (legacy === undefined) return
        const entry = envelope(snapshot(readWorld(legacy)))
        await createIn(tx, 'Мир из прежнего автосохранения', entry, legacyId)
        await request(tx.objectStore('worlds').put(legacy, 'legacy-current-archive'))
        await request(tx.objectStore('worlds').delete('current'))
      })
    },
    async list(): Promise<WorldInfo[]> {
      return transaction(db, ['catalog'], 'readonly', async tx => {
        const all: WorldInfo[] = await request(tx.objectStore('catalog').getAll())
        return all.sort((a, b) => b.updated - a.updated || a.id.localeCompare(b.id))
      })
    },
    async create(name: string, world: World) {
      const entry = envelope(snapshot(world))
      readWorld(entry.payload)
      const id = globalThis.crypto?.randomUUID?.() ??
        Array.from(globalThis.crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, '0')).join('')
      return transaction(db, stores, 'readwrite', tx => createIn(tx, nameFor(name), entry, id))
    },
    async load(id: string, backup = false) {
      return transaction(db, stores, 'readonly', async tx => {
        const info: WorldInfo | undefined = await request(tx.objectStore('catalog').get(id))
        const data: Snapshots | undefined = await request(tx.objectStore('snapshots').get(id))
        if (!info || !data) throw new Error('Мир не найден.')
        if (!backup) {
          try { return { info, world: await hydrateHistory(tx, id, decode(data.current)), recovered: false } }
          catch { /* Try the previous committed snapshot. */ }
        }
        try { return { info, world: await hydrateHistory(tx, id, decode(data.backup)), recovered: true } }
        catch { throw new Error('Нет читаемого снимка для восстановления.') }
      })
    },
    async write(id: string, revision: number, payload: Payload) {
      readWorld(payload)
      const current = envelope(payload)
      return transaction(db, stores, 'readwrite', async tx => {
        const info = await check(tx, id, revision)
        const snapshots = tx.objectStore('snapshots')
        const previous: Snapshots | undefined = await request(snapshots.get(id))
        const backup = decodable(previous?.current) ? previous?.current : decodable(previous?.backup) ? previous?.backup : undefined
        const next: WorldInfo = { ...info, seed: payload.seed, tick: payload.tick, version: payload.version,
          revision: revision + 1, updated: Date.now(), hasBackup: Boolean(backup) }
        await request(snapshots.put({ current, backup }, id))
        await request(tx.objectStore('catalog').put(next))
        await archive(tx, id, payload)
        return next
      })
    },
    async historyPage(id: string, before: number | null, category: string, limit = 30) {
      const bound = Math.min(archivedHistoryLimit, Math.max(1, limit))
      if (before !== null && before <= 1) return { entries: [] as GameEvent[], next: null }
      return transaction(db, ['historyPages'], 'readonly', async tx => new Promise<{
        entries: GameEvent[]; next: number | null
      }>((resolve, reject) => {
        const entries: GameEvent[] = []
        const upper = (before ?? Number.MAX_SAFE_INTEGER) - 1
        const cursor = tx.objectStore('historyPages').openCursor(range(id, 0, pageOf(upper)), 'prev')
        cursor.onerror = () => reject(cursor.error)
        cursor.onsuccess = () => {
          const item = cursor.result
          if (!item) { resolve({ entries, next: null }); return }
          const page = item.value as EventPage
          for (let i = page.length - 1; i >= 0; i--) {
            const event = page[i]
            if (event.id > upper || (category !== 'all' && event.category !== category)) continue
            if (entries.length >= bound) { resolve({ entries, next: entries.at(-1)!.id }); return }
            entries.push(event)
          }
          item.continue()
        }
      }))
    },
    async rename(info: WorldInfo, name: string) {
      return transaction(db, ['catalog'], 'readwrite', async tx => {
        const current = await check(tx, info.id, info.revision)
        const next = { ...current, name: nameFor(name), revision: current.revision + 1, updated: Date.now() }
        await request(tx.objectStore('catalog').put(next))
        return next
      })
    },
    async remove(info: WorldInfo) {
      return transaction(db, stores, 'readwrite', async tx => {
        await check(tx, info.id, info.revision)
        await request(tx.objectStore('snapshots').delete(info.id))
        await request(tx.objectStore('catalog').delete(info.id))
        await request(tx.objectStore('historyPages').delete(range(info.id)))
      })
    },
  }
}

export type WorldStore = ReturnType<typeof worldStore>

export function saveError(error: unknown) {
  if (error instanceof DOMException && error.name === 'QuotaExceededError') {
    return 'Хранилище браузера заполнено. Экспортируй мир и освободи место перед повторной записью.'
  }
  return error instanceof Error ? error.message : 'Не удалось сохранить мир.'
}
