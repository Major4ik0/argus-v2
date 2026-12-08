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
    await createWorld(page, 'Альфа', 12)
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

    // Corrupt current without changing the last committed backup.
    await other.evaluate(id => new Promise((resolve, reject) => {
      const open = indexedDB.open('argus-living-islands', 2)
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
    assert.deepEqual(errors, [])
    await context.close()
  })
})
