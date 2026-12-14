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
