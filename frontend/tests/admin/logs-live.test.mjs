import assert from 'node:assert/strict'
import { join } from 'node:path'
import { test } from 'node:test'
import { browserHarness } from '../sandbox/browserSupport.mjs'

const backend = process.env.ARGUS_LIVE_BACKEND_ORIGIN
const logsPath = '/api/v1/admin/logs'
const websocketPath = '/api/v1/admin/ws/logs'
const role = 'role_000000000000000000000004'
const marker = phase => 'system-log-fixture-' + phase
const consoleStatus = (page, status) => page.getByText('Консоль событий', { exact: false })
  .locator('..').getByText(status, { exact: true })

async function openProbe(page) {
  await page.evaluate(path => {
    const url = new URL(path, location.href)
    url.protocol = 'ws:'
    const socket = new WebSocket(url)
    window.logsProbe = { events: [], closeCode: null }
    socket.addEventListener('message', event => window.logsProbe.events.push(JSON.parse(event.data)))
    socket.addEventListener('close', event => { window.logsProbe.closeCode = event.code })
  }, websocketPath)
}

async function expectHandshakeDenied(page) {
  await openProbe(page)
  await page.waitForFunction(() => window.logsProbe.closeCode === 1006)
  assert.deepEqual(await page.evaluate(() => window.logsProbe.events), [])
}

test('System logs use cookie authorization, the initial buffer, live delivery, REST recovery and revocation', {
  skip: !backend || process.env.ARGUS_TEST_LOGS !== '1', timeout: 90000,
}, async () => {
  await browserHarness(async (browser, origin) => {
    const owner = await browser.newContext()
    const light = await browser.newContext({ colorScheme: 'light' })
    const dark = await browser.newContext({ colorScheme: 'dark' })
    const anonymous = await browser.newContext()
    for (const [context, token, theme] of [
      [owner, 'live-owner-fixture', 'light'],
      [light, 'live-target-a-fixture', 'light'],
      [dark, 'live-target-b-fixture', 'dark'],
    ]) {
      await context.addCookies([{ name: 'argus_session', value: token, url: origin, httpOnly: true }])
      await context.addInitScript(theme => localStorage.setItem('site_theme', theme), theme)
    }

    let websocketUnavailable = true
    await dark.routeWebSocket('**' + websocketPath, socket => {
      if (websocketUnavailable) socket.close({ code: 1011 })
      else socket.connectToServer()
    })
    // Keep theme local to each browser context. Authorization and all log responses come from ARGUS.
    for (const context of [light, dark]) {
      await context.route('**/api/v1/admin/settings', route => route.fulfill({ json: {} }))
    }

    async function emit(phase) {
      const response = await owner.request.post(origin + '/api/fixture/logs/' + phase)
      assert.equal(response.status(), 204, await response.text())
    }

    const denied = await anonymous.newPage()
    assert.equal((await denied.goto(origin + logsPath)).status(), 401)
    await expectHandshakeDenied(denied)

    await emit('initial')
    const livePage = await light.newPage()
    const restPage = await dark.newPage()
    livePage.on('websocket', socket => {
      if (new URL(socket.url()).pathname === websocketPath) assert.equal(new URL(socket.url()).search, '')
    })
    const fallback = restPage.waitForResponse(response => new URL(response.url()).pathname === logsPath && response.ok())
    await Promise.all([livePage.goto(origin + '/admin/logs'), restPage.goto(origin + '/admin/logs')])
    await consoleStatus(livePage, 'Подключено').waitFor()
    await consoleStatus(restPage, 'Резервное обновление').waitFor()
    assert.equal((await fallback).headers()['cache-control'], 'no-store')
    for (const [page, darkTheme] of [[livePage, false], [restPage, true]]) {
      await page.getByText(marker('initial'), { exact: false }).waitFor()
      assert.equal(await page.locator('html').evaluate(node => node.classList.contains('dark')), darkTheme)
      if (process.env.ARGUS_LOGS_SCREENSHOTS) {
        await page.screenshot({
          path: join(process.env.ARGUS_LOGS_SCREENSHOTS, darkTheme ? 'logs-dark-rest.png' : 'logs-light-live.png'),
          animations: 'disabled',
        })
      }
    }

    await emit('live')
    await livePage.getByText(marker('live'), { exact: false }).waitFor()
    await emit('rest')
    await restPage.getByText(marker('rest'), { exact: false }).waitFor()
    websocketUnavailable = false
    await consoleStatus(restPage, 'Подключено').waitFor()
    await restPage.getByText(marker('rest'), { exact: false }).waitFor()

    const probe = await light.newPage()
    assert.equal((await probe.goto(origin + logsPath)).status(), 200)
    await openProbe(probe)
    await probe.waitForFunction(() => window.logsProbe.events[0]?.type === 'INIT_LOGS')
    const games = origin + '/api/v1/admin/games'
    assert.equal((await anonymous.request.get(games)).status(), 401)
    const [review, admin, user] = await Promise.all(['owner', 'admin', 'user'].map(async name => {
      const context = await browser.newContext({locale: 'ru-RU', viewport: {width: 1366, height: 768}})
      await context.addCookies([{ name: 'argus_session', value: 'review-' + name + '-fixture', url: origin, httpOnly: true }])
      return context
    }))
    const theme = process.env.ARGUS_GAME_THEME || 'light'
    await review.addInitScript(theme => localStorage.setItem('site_theme', theme), theme)
    const gamePage = await review.newPage()
    async function capture(state) {
      if (!process.env.ARGUS_GAME_SCREENSHOTS) return
      await gamePage.evaluate(() => window.scrollTo({top: 0, behavior:'instant'}))
      assert.equal(await gamePage.locator('html').evaluate(node => node.classList.contains('dark')), theme === 'dark')
      assert.ok(await gamePage.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await gamePage.screenshot({
        path: join(process.env.ARGUS_GAME_SCREENSHOTS, state + '-' + theme + '.png'),
        fullPage: true, animations: 'disabled',
      })
    }
    gamePage.setDefaultTimeout(12000)
    await gamePage.goto(origin + '/admin/games')
    const button = name => gamePage.getByRole('button', { name, exact: true })
    await button('Уведомления').click()
    await button('Тест · Counter-Strike').click()
    await gamePage.getByText('Тестовое уведомление добавлено в историю').waitFor()
    const snapshot = await owner.request.get(games)
    assert.equal(snapshot.headers()['cache-control'], 'no-store')
    const { settings, history } = await snapshot.json()
    assert.ok(history.some(item => item.title === 'Сбой'))
    assert.ok(history.some(item => item.title === 'Тест'))
    await gamePage.getByLabel('Только критические', { exact: true }).click()
    settings.alerts.enabled = false
    assert.equal((await owner.request.put(games, {data: settings})).status(), 200)
    await button('Сохранить').click()
    await button('Подтвердить').click()
    await gamePage.getByText(/Настройки уже изменены/).waitFor()
    await capture('revision')
    await button('Обновить данные и сбросить черновик').click()
    await button('Сохранить').waitFor({state: 'detached'})
    await button('Тест · Counter-Strike').click()
    await gamePage.getByText(/не отправлено.*выключены/).waitFor()
    await capture('suppressed')
    async function deniedGames(context) {
      assert.equal((await context.request.get(games)).status(), 403)
      assert.equal((await context.request.put(games, {data: settings})).status(), 403)
      for (const game of ['cs', 'tavern']) {
        assert.equal((await context.request.post(games + '/' + game, {data: {action:'test'}})).status(), 403)
      }
    }
    for (const context of [user, admin, light]) await deniedGames(context)
    await openProbe(gamePage)
    await gamePage.waitForFunction(() => window.logsProbe.events[0]?.type === 'INIT_LOGS')
    await gamePage.evaluate(async () => {
      window.channels = await Promise.all(['/ws', '/admin/ws'].map(path => new Promise(resolve => {
        const socket = new WebSocket('ws://' + location.host + '/api/v1/kiosk' + path)
        const events = []
        socket.onmessage = event => {
          events.push(event.data)
          if (event.data.includes('CONNECTED')) resolve({ socket, events })
        }
      })))
    })
    assert.equal((await owner.request.post(origin + '/api/fixture/revoke')).status(), 204)
    await button('Уведомления').waitFor({state: 'detached'})
    await deniedGames(review)
    const fresh = (await (await owner.request.get(games)).json()).settings
    fresh.alerts.enabled = true
    assert.equal((await owner.request.put(games, {data: fresh})).status(), 200)
    assert.ok((await (await owner.request.post(games + '/tavern', {data: {action:'test'}})).json()).delivered)
    await emit('restricted')
    await gamePage.waitForFunction(() => JSON.stringify(window.logsProbe.events).includes('system-log-fixture-restricted'))
    await gamePage.evaluate(() => window.channels.forEach(({socket}) => socket.send('ping')))
    await gamePage.waitForFunction(() => window.channels.every(c => c.events.includes('pong')))
    const forbidden = /game-private-fixture|\/admin\/games|TEACHER_NOTIFICATION|Сбой|Тестовое уведомление/
    assert.doesNotMatch(await gamePage.evaluate(() => JSON.stringify([window.logsProbe.events, window.channels.map(c => c.events)])), forbidden)
    assert.doesNotMatch(await probe.evaluate(() => JSON.stringify(window.logsProbe.events)), forbidden)
    assert.doesNotMatch(await (await light.request.get(origin + logsPath)).text(), forbidden)
    for (const context of [user, admin, light, review, owner]) {
      const inbox = await context.request.get(origin + '/api/v1/notifications/')
      assert.equal(inbox.status(), 200)
      assert.equal((await inbox.json()).unread_count, 0)
      assert.deepEqual((await inbox.json()).items, [])
      const access = await context.request.get(origin + '/api/v1/admin/me/permissions')
      assert.equal((await access.json()).missed_errors_count, 0)
      assert.deepEqual((await access.json()).missed_errors, [])
    }
    for (const context of [admin, owner]) {
      const missed = await context.request.get(origin + '/api/v1/admin/missed-errors')
      assert.equal(missed.status(), 200)
      assert.deepEqual((await missed.json()).items, [])
    }
    await review.close()
    const revoked = await owner.request.put(origin + '/api/v1/admin/access-control/roles/' + role, {
      data: { name: 'Live fixture', permissions: { can_view_admin: true, tab_monitoring: true } },
    })
    assert.equal(revoked.status(), 200, await revoked.text())
    await probe.waitForFunction(() => window.logsProbe.closeCode === 1008)
    await Promise.all([livePage, restPage].map(page =>
      page.getByText('Доступ отозван администратором', { exact: true }).waitFor()))
    assert.equal(await livePage.getByText(marker('initial'), { exact: false }).count(), 0)
    assert.equal((await light.request.get(origin + logsPath)).status(), 403)
    await expectHandshakeDenied(probe)

    await emit('restricted')
    const authorized = await owner.request.get(origin + logsPath)
    assert.equal(authorized.status(), 200)
    assert.ok((await authorized.json()).logs.some(log => log.message.includes(marker('restricted'))))
  }, { port: 4186, proxy: { '/api': { target: backend, ws: true } } })
})
