import assert from 'node:assert/strict'
import { test } from 'node:test'
import { browserHarness, createWorld, selectWorld, worldsInDB } from './browserSupport.mjs'
import { historical } from './historical.mjs'

test('production routes, local migration, manager, recovery, tab conflict and offline simulation', { timeout: 90000 }, async () => {
  await browserHarness(async (browser, origin) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, acceptDownloads: true })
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
    await page.getByRole('button', { name: 'В меню' }).tap()
    await createWorld(page, 'Бета', 45)
    // Wait for the first canvas resize and status layout to settle.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    const draws = await page.evaluate(() => window.sandboxDraws)
    await page.waitForTimeout(450)
    assert.equal(await page.evaluate(() => window.sandboxDraws), draws, 'an unchanged paused map is not redrawn')
    requests.length = 0
    await context.setOffline(true)
    await page.getByRole('button', { name: '16×', exact: true }).tap()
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
    await page.getByRole('button', { name: 'Пауза' }).tap()
    await page.getByRole('button', { name: 'Сохранить', exact: true }).tap()
    await page.waitForTimeout(400)
    assert.deepEqual(requests, [], 'playing and saving trigger no HTTP requests')
    assert.deepEqual(sockets, [])
    await context.setOffline(false)

    const other = await context.newPage()
    await other.goto(origin + '/sandbox')
    await selectWorld(other, 'Бета').getByRole('button', { name: 'Загрузить' }).click()
    await page.getByText('Законы мира', { exact: true }).tap()
    await page.getByLabel('Погода').uncheck()
    await page.waitForTimeout(300)
    await other.getByText('Законы мира', { exact: true }).tap()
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
    await page.evaluate(() => {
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
    await page.getByRole('button', { name: 'Сохранить', exact: true }).tap()
    await page.getByText('Мир сохранён на устройстве', { exact: true }).waitFor()

    // A matching checksum must not make an invalid current save eligible as the backup.
    await page.evaluate(id => new Promise((resolve, reject) => {
      const open = indexedDB.open('argus-living-islands', 3)
      open.onsuccess = () => {
        const db = open.result
        const tx = db.transaction('snapshots', 'readwrite')
        const store = tx.objectStore('snapshots')
        const read = store.get(id)
        read.onsuccess = () => {
          const saved = read.result
          saved.current.payload.version = 999
          const { terrain, ...rest } = saved.current.payload
          let sum = 2166136261
          for (const tile of terrain) sum = Math.imul(sum ^ tile, 16777619)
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
      const open = indexedDB.open('argus-living-islands', 3)
      open.onsuccess = () => {
        const db = open.result
        const request = db.transaction('snapshots').objectStore('snapshots').get(id)
        request.onsuccess = () => {
          const saved = request.result
          resolve(saved.current.payload.version === 9 && saved.backup.payload.version === 9)
          db.close()
        }
      }
    }), original.id)

    // Corrupt current without changing the last committed backup.
    await other.evaluate(id => new Promise((resolve, reject) => {
      const open = indexedDB.open('argus-living-islands', 3)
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
    await other.getByText('Восстановлена резервная копия.', { exact: true }).waitFor()
    await other.getByText('Законы мира', { exact: true }).tap()
    assert.equal(await other.getByLabel('Рост лесов').isChecked(), true)
    await other.evaluate(() => {
      const input = document.querySelector('[data-law=weather]')
      for (let i = 0; i < 36; i++) {
        input.checked = !input.checked
        input.dispatchEvent(new Event('change', { bubbles: true }))
      }
    })
    await other.getByText('История мира', { exact: true }).tap()
    await other.locator('[data-history-category]').selectOption('player')
    await other.waitForFunction(() => document.querySelectorAll('[data-history-items] li').length === 30)
    await other.getByRole('button', { name: 'Раньше' }).tap()
    await other.waitForFunction(() => document.querySelectorAll('[data-history-items] li').length > 30)
    const historyDownload = other.waitForEvent('download')
    await other.getByRole('button', { name: 'Экспорт истории' }).tap()
    assert.match((await historyDownload).suggestedFilename(), /history-45\.json$/)
    assert.deepEqual(errors, [])
    await context.close()

    const fallback = await browser.newContext()
    await fallback.addInitScript(() => Object.defineProperty(globalThis, 'Worker', { value: undefined }))
    const localPage = await fallback.newPage()
    await localPage.goto(origin + '/sandbox')
    await createWorld(localPage, 'Локальная генерация', '42')
    await localPage.locator('canvas').waitFor()
    assert.equal((await worldsInDB(localPage))[0].seed, 42)
    await fallback.close()
  })
})
