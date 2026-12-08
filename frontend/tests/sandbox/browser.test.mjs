import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { browserHarness, createWorld, selectWorld, windowsProfile, worldsInDB } from './browserSupport.mjs'
import { record } from '../../src/sandbox/events.ts'
import { readWorld, snapshot } from '../../src/sandbox/storage.ts'
import { integrity } from '../../src/sandbox/worldStore.ts'
import { historical } from './historical.mjs'

test('production routes, local migration, manager, recovery, tab conflict and offline simulation', { timeout: 90000 }, async () => {
  await browserHarness(async (browser, origin) => {
    const denied = await browser.newPage()
    const blockedAssets = []
    denied.on('request', request => blockedAssets.push(request.url()))
    await denied.goto(origin + '/sandbox')
    await denied.getByRole('heading', { name: /недоступны/ }).waitFor()
    assert.ok(!blockedAssets.some(url => /SandboxPage-|simulation\.worker/.test(url)))
    await denied.getByRole('link', { name: 'Вернуться в АРГУС' }).click()
    await denied.waitForURL(origin + '/')
    await denied.close()

    const context = await browser.newContext({ viewport: { width: 1024, height: 768 }, acceptDownloads: true })
    await windowsProfile(context)
    const page = await context.newPage()
    const requests = []
    const sockets = []
    const errors = []
    page.on('request', request => requests.push(request.url()))
    page.on('websocket', socket => sockets.push(socket.url()))
    page.on('pageerror', error => errors.push(error.message))
    for (const path of ['/', '/display', '/kiosk', '/admin']) {
      requests.length = 0
      assert.equal((await page.goto(origin + path)).status(), 200)
      await page.waitForTimeout(100)
      assert.ok(!requests.some(url => url.includes('/assets/SandboxPage-')), path)
    }
    await page.goto(origin + '/')
    await page.evaluate(fixture => new Promise((resolve, reject) => {
      const open = indexedDB.open('argus-living-islands', 1)
      open.onupgradeneeded = () => open.result.createObjectStore('worlds')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const db = open.result
        const write = db.transaction('worlds', 'readwrite')
        write.objectStore('worlds').put(fixture, 'current')
        write.oncomplete = () => { db.close(); resolve() }
        write.onabort = () => { db.close(); reject(write.error) }
      }
    }), historical(7))
    requests.length = 0
    sockets.length = 0
    await page.addInitScript(() => {
      window.sandboxDraws = 0
      const draw = CanvasRenderingContext2D.prototype.drawImage
      CanvasRenderingContext2D.prototype.drawImage = function (...args) {
        window.sandboxDraws++
        return draw.apply(this, args)
      }
    })
    await page.goto(origin + '/sandbox/')
    await selectWorld(page, 'Мир из прежнего автосохранения').waitFor()
    assert.equal((await worldsInDB(page)).length, 1)
    const workerUrl = page.waitForEvent('worker')
    await createWorld(page, 'Альфа', 12)
    const worker = await workerUrl
    const workerRoundtrip = await page.evaluate(async url => {
      const probe = new Worker(url, { type: 'module' })
      const call = request => new Promise((resolve, reject) => {
        probe.onerror = reject
        probe.onmessage = event => resolve(event.data)
        probe.postMessage(request)
      })
      try {
        const created = await call({ type: 'create', requestId: 1, seed: 42, kind: 'island' })
        const delta = await call({ type: 'batch', requestId: 2, expectedRevision: 0, steps: 2, commands: [
          { type: 'terrain', points: [5], surface: 3, radius: 0 },
        ] })
        return { seed: created.world?.seed, terrainBytes: created.world?.terrain.byteLength,
          tick: delta.tick, positions: [...delta.positions] }
      } finally { probe.terminate() }
    }, worker.url())
    assert.deepEqual(workerRoundtrip, { seed: 42, terrainBytes: 512 * 512, tick: 2, positions: [5] })
    await page.getByRole('button', { name: 'В меню' }).click()
    await createWorld(page, 'Бета', 45)
    await page.locator('[data-runtime=worker]').waitFor()
    await page.getByText('Графика', { exact: true }).click()
    await page.locator('[data-graphics-profile]').selectOption('minimal')
    assert.equal(await page.locator('[data-graphics=fps]').inputValue(), '30')
    assert.equal(await page.locator('[data-graphics=detail]').inputValue(), '0')
    await page.locator('[data-graphics=fps]').selectOption('60')
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('argus-sandbox-graphics')).values.fps), 60)
    await page.getByText('Графика', { exact: true }).click()
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    // Wait for the first canvas resize and status layout to settle.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    const draws = await page.evaluate(() => window.sandboxDraws)
    await page.waitForTimeout(450)
    assert.equal(await page.evaluate(() => window.sandboxDraws), draws, 'an unchanged paused map is not redrawn')
    requests.length = 0
    await context.setOffline(true)
    await page.getByRole('button', { name: '16×', exact: true }).click()
    await page.waitForFunction(() => document.querySelector('[data-value=time]').textContent !== 'Год 0 · День 0')
    const frozen = await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true })
      const before = document.querySelector('[data-value=time]').textContent
      document.dispatchEvent(new Event('visibilitychange'))
      return before
    })
    await page.waitForTimeout(500)
    assert.equal(await page.locator('[data-value=time]').textContent(), frozen)
    await page.evaluate(() => {
      delete document.hidden
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await page.getByRole('button', { name: 'Пауза' }).click()
    await page.getByRole('button', { name: 'Сохранить', exact: true }).click()
    await page.waitForTimeout(400)
    assert.deepEqual(requests, [], 'playing and saving trigger no HTTP requests')
    assert.deepEqual(sockets, [])
    await context.setOffline(false)

    const other = await context.newPage()
    await other.goto(origin + '/sandbox')
    await selectWorld(other, 'Бета').getByRole('button', { name: 'Загрузить' }).click()
    await page.getByText('Законы мира', { exact: true }).click()
    await page.getByLabel('Погода').uncheck()
    await page.waitForTimeout(300)
    await other.getByText('Законы мира', { exact: true }).click()
    await other.getByLabel('Рост лесов').uncheck()
    await other.getByText('Мир изменён или удалён в другой вкладке.', { exact: false }).waitFor()
    await other.getByRole('button', { name: 'Сохранить как копию' }).click()
    await other.getByRole('button', { name: 'В меню' }).click()
    await selectWorld(other, 'Бета · копия').waitFor()
    assert.equal((await worldsInDB(other)).length, 4)

    await other.getByRole('article').filter({ hasText: 'Альфа' }).getByRole('button', { name: 'Дублировать' }).click()
    const alphaCopy = selectWorld(other, 'Альфа · копия')
    await alphaCopy.waitFor()
    other.once('dialog', dialog => dialog.accept('Проверочный мир'))
    await alphaCopy.getByRole('button', { name: 'Переименовать' }).click()
    await selectWorld(other, 'Проверочный мир').waitFor()
    const download = other.waitForEvent('download')
    await selectWorld(other, 'Проверочный мир').getByRole('button', { name: 'Экспорт', exact: true }).click()
    const file = await download
    assert.match(file.suggestedFilename(), /12\.json$/)
    other.once('dialog', dialog => dialog.accept())
    await selectWorld(other, 'Проверочный мир').getByRole('button', { name: 'Удалить' }).click()
    await selectWorld(other, 'Проверочный мир').waitFor({ state: 'detached' })

    // Fail after the snapshots put, before metadata put. The transaction must roll both back.
    await page.workers().at(-1).evaluate(() => {
      const put = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function (...args) {
        if (this.name === 'catalog') {
          IDBObjectStore.prototype.put = put
          throw new DOMException('Injected quota failure', 'QuotaExceededError')
        }
        return put.apply(this, args)
      }
    })
    const original = (await worldsInDB(page)).find(item => item.name === 'Бета')
    await page.getByLabel('Рост лесов').uncheck()
    await page.getByText('Хранилище браузера заполнено.', { exact: false }).waitFor()
    assert.equal((await worldsInDB(page)).find(item => item.id === original.id).revision, original.revision)
    await page.getByRole('button', { name: 'Сохранить', exact: true }).click()
    await page.getByText('Мир сохранён на устройстве', { exact: true }).waitFor()

    // A matching checksum must not make an invalid current save eligible as the backup.
    await page.evaluate(id => new Promise((resolve, reject) => {
      const open = indexedDB.open('argus-living-islands', 4)
      open.onsuccess = () => {
        const db = open.result
        const tx = db.transaction('snapshots', 'readwrite')
        const store = tx.objectStore('snapshots')
        const read = store.get(id)
        read.onsuccess = () => {
          const saved = read.result
          saved.current.payload.nextId = 0
          const { terrain, layers, ...rest } = saved.current.payload
          let sum = 2166136261
          for (const tile of terrain) sum = Math.imul(sum ^ tile, 16777619)
          for (const key of ['height', 'biome', 'temperature', 'moisture', 'fertility', 'vegetation', 'water', 'flow']) {
            for (const byte of layers[key]) sum = Math.imul(sum ^ byte, 16777619)
          }
          const json = JSON.stringify(rest)
          for (let i = 0; i < json.length; i++) sum = Math.imul(sum ^ json.charCodeAt(i), 16777619)
          saved.current.integrity = sum >>> 0
          store.put(saved, id)
        }
        tx.oncomplete = () => { db.close(); resolve() }
        tx.onabort = () => { db.close(); reject(tx.error) }
      }
      open.onerror = () => reject(open.error)
    }), original.id)
    await page.getByLabel('Погода').check()
    await page.waitForFunction(id => new Promise(resolve => {
      const open = indexedDB.open('argus-living-islands', 4)
      open.onsuccess = () => {
        const db = open.result
        const request = db.transaction('snapshots').objectStore('snapshots').get(id)
        request.onsuccess = () => {
          const saved = request.result
          resolve(saved.current.payload.nextId > 0 && saved.backup.payload.nextId > 0)
          db.close()
        }
      }
    }), original.id)

    // Close the active writer before corrupting its current copy.
    await page.close()
    await other.evaluate(id => new Promise((resolve, reject) => {
      const open = indexedDB.open('argus-living-islands', 4)
      open.onsuccess = () => {
        const db = open.result
        const tx = db.transaction('snapshots', 'readwrite')
        const store = tx.objectStore('snapshots')
        const request = store.get(id)
        request.onsuccess = () => {
          const saved = request.result
          assertBackup(saved)
          saved.current.integrity ^= 1
          store.put(saved, id)
        }
        tx.oncomplete = () => { db.close(); resolve() }
        tx.onabort = () => { db.close(); reject(tx.error) }
      }
      open.onerror = () => reject(open.error)
      function assertBackup(saved) { if (!saved.backup) throw Error('Missing backup') }
    }), original.id)
    await other.reload()
    await selectWorld(other, 'Бета').getByRole('button', { name: 'Загрузить' }).click()
    await other.getByText('Восстановлена резервная копия.', { exact: true }).waitFor({ timeout: 8000 }).catch(async error => {
      throw new Error(`${error.message}; ${await other.locator('.li-save').textContent()}; ${await other.locator('.li-front-note').textContent()}`)
    })
    await other.getByText('Законы мира', { exact: true }).click()
    assert.equal(await other.getByLabel('Рост лесов').isChecked(), true)
    await other.evaluate(() => {
      const input = document.querySelector('[data-law=weather]')
      for (let i = 0; i < 700; i++) {
        input.checked = !input.checked
        input.dispatchEvent(new Event('change', { bubbles: true }))
      }
    })
    await other.getByText('История мира', { exact: true }).click()
    await other.locator('[data-history-category]').selectOption('player')
    await other.waitForFunction(() => document.querySelectorAll('[data-history-items] li').length === 30)
    await other.getByRole('button', { name: 'Раньше' }).click()
    await other.waitForFunction(() => document.querySelectorAll('[data-history-items] li').length > 30)
    const historyDownload = other.waitForEvent('download')
    await other.getByRole('button', { name: 'Экспорт истории' }).click()
    const historyFile = await historyDownload
    assert.match(historyFile.suggestedFilename(), /history-45\.json$/)
    const retained = JSON.parse(await readFile(await historyFile.path(), 'utf8'))
    assert.ok(retained.length >= 700)
    assert.equal(new Set(retained.map(event => event.id)).size, retained.length)
    const exported = other.waitForEvent('download')
    await other.getByRole('button', { name: 'Экспорт', exact: true }).click()
    const worldFile = await exported
    const saved = JSON.parse(await readFile(await worldFile.path(), 'utf8'))
    assert.equal(saved.history.length, retained.length)
    await other.locator('input[type=file]').setInputFiles({
      name: 'Повторный импорт.json', mimeType: 'application/json', buffer: await readFile(await worldFile.path()),
    })
    await other.waitForFunction(() => new Promise(resolve => {
      const open = indexedDB.open('argus-living-islands', 4)
      open.onsuccess = () => {
        const db = open.result
        const catalog = db.transaction('catalog').objectStore('catalog').getAll()
        catalog.onsuccess = () => { resolve(catalog.result.some(world => world.name === 'Повторный импорт')); db.close() }
      }
    }))
    await other.getByRole('button', { name: 'В меню' }).click()
    await selectWorld(other, 'Повторный импорт').waitFor()
    await other.waitForFunction(() => document.querySelectorAll('.li-worlds article').length === 5)
    assert.deepEqual(errors, [])
    await context.close()

    const fallback = await browser.newContext()
    await windowsProfile(fallback, '6.1', '0.1.0')
    await fallback.addInitScript(() => Object.defineProperty(globalThis, 'Worker', { value: undefined }))
    const localPage = await fallback.newPage()
    await localPage.goto(origin + '/sandbox')
    await createWorld(localPage, 'Локальная генерация', '42')
    await localPage.locator('canvas').waitFor()
    assert.equal((await worldsInDB(localPage))[0].seed, 42)
    await fallback.close()
  })
})

test('IndexedDB v3 event rows become pages and survive export from a v9 world', { timeout: 35000 }, async () => {
  await browserHarness(async (browser, origin) => {
    const context = await browser.newContext({ acceptDownloads: true })
    await windowsProfile(context)
    const page = await context.newPage()
    await page.goto(origin + '/')
    const world = readWorld(historical(8))
    for (let i = 0; i < 333; i++) record(world, 'Локальное событие', 'player', 'test', [], 0, { i })
    const payload = { ...snapshot(world), version: 9, history: world.history.slice(-256) }
    for (const key of ['size', 'layers', 'generation']) delete payload[key]
    const checksum = integrity(payload)
    await page.evaluate(({ payload, checksum, history }) => new Promise((resolve, reject) => {
      const open = indexedDB.open('argus-living-islands', 3)
      open.onupgradeneeded = () => {
        open.result.createObjectStore('worlds')
        open.result.createObjectStore('catalog', { keyPath: 'id' })
        open.result.createObjectStore('snapshots')
        open.result.createObjectStore('history')
      }
      open.onsuccess = () => {
        const db = open.result
        const tx = db.transaction(['catalog', 'snapshots', 'history'], 'readwrite')
        const id = 'before-upgrade'
        tx.objectStore('catalog').put({ id, name: 'Мир v9', revision: 1, version: 9, updated: Date.now(),
          created: Date.now(), seed: payload.seed, tick: payload.tick, hasBackup: false })
        tx.objectStore('snapshots').put({ current: { integrity: checksum, payload: { ...payload, terrain: Uint8Array.from(payload.terrain) } } }, id)
        for (const event of history) tx.objectStore('history').put(event, [id, event.id])
        tx.oncomplete = () => { db.close(); resolve() }
        tx.onabort = () => { db.close(); reject(tx.error) }
      }
      open.onerror = () => reject(open.error)
    }), { payload: { ...payload, terrain: Array.from(payload.terrain) }, checksum, history: world.history })
    await page.goto(origin + '/sandbox')
    const restored = selectWorld(page, 'Мир v9')
    await restored.waitFor()
    const file = page.waitForEvent('download')
    await restored.getByRole('button', { name: 'Экспорт', exact: true }).click()
    const exported = JSON.parse(await readFile(await (await file).path(), 'utf8'))
    assert.deepEqual(exported.history, world.history)
    await context.close()
  })
})

test('generation, cancellation, layer selector and paused editor on a 128-cell map', { timeout: 45000 }, async () => {
  await browserHarness(async (browser, origin) => {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, acceptDownloads: true })
    await windowsProfile(context)
    const page = await context.newPage()
    const requests = []
    page.on('request', request => requests.push(request.url()))
    await page.goto(origin + '/sandbox')
    await page.getByRole('button', { name: 'Новый мир', exact: true }).click()
    await page.locator('[name=worldSize]').selectOption('1024')
    await page.evaluate(() => {
      const progress = document.querySelector('[data-generation]')
      const cancel = document.querySelector('[data-action=cancel-generation]')
      const pending = new MutationObserver(() => {
        if (!progress.hidden) { pending.disconnect(); cancel.click() }
      })
      pending.observe(progress, { attributes: true })
      document.querySelector('.li-settings button[type=submit]').click()
    })
    await page.locator('.li-front-note').filter({ hasText: 'Генерация отменена.' }).waitFor()
    assert.equal((await worldsInDB(page)).length, 0)
    await page.locator('[name=worldSize]').selectOption('128')
    await page.locator('[name=kind]').selectOption('blank')
    await page.locator('[name=seed]').fill('123')
    await page.locator('[name=name]').fill('Тест ландшафта')
    await page.getByRole('button', { name: 'Создать мир', exact: true }).click()
    await page.locator('[data-runtime=worker]').waitFor()
    await page.getByText('128 × 128 · сид 123', { exact: true }).waitFor()
    await context.setOffline(true)
    requests.length = 0

    await page.getByText('Слои и ресурсы', { exact: true }).click()
    const canvas = page.locator('canvas')
    await page.locator('[data-tool="edit:land"]').click()
    await canvas.click()
    await page.locator('[data-tool=look]').click()
    await canvas.click()
    await page.locator('.li-cell-inspect').getByText(/Трава.*Луга/).waitFor()
    await page.locator('[data-map-view]').selectOption('height')
    await page.getByRole('button', { name: 'Отменить правку' }).click()
    await page.locator('.li-cell-inspect').getByText(/Океан/).first().waitFor()
    await page.getByRole('button', { name: 'Повторить правку' }).click()
    await page.locator('.li-cell-inspect').getByText(/Трава.*Луга/).waitFor()
    const exportRequest = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Экспорт', exact: true }).click()
    const payload = JSON.parse(await readFile(await (await exportRequest).path(), 'utf8'))
    assert.equal(payload.size, 128)
    assert.equal(Buffer.from(payload.layers.height, 'base64').length, 128 ** 2)
    assert.deepEqual(requests, [])
    await context.close()
  })
})
