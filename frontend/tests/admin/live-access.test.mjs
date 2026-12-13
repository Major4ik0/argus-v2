import assert from 'node:assert/strict'
import { test } from 'node:test'
import { join } from 'node:path'
import { browserHarness } from '../sandbox/browserSupport.mjs'
import { ROLE_PRESETS } from '../../src/components/admin/userRolePresets.ts'

const real = process.env.ARGUS_LIVE_BACKEND_ORIGIN
const permissionsPath = '/api/v1/admin/me/permissions'
const accessPath = '/api/v1/admin/ws/access'
const ownerToken = 'live-owner-fixture'
const targetA = 'live-target-a-fixture'
const targetB = 'live-target-b-fixture'
const role = 'role_000000000000000000000004'
const revoked = 'Доступ отозван администратором'

test('live rights across independent browsers, role and bulk changes, reconnect and session revocation', { timeout: 90_000 }, async () => {
  await browserHarness(async (browser, origin) => {
    const owner = await browser.newContext()
    const first = await browser.newContext()
    const second = await browser.newContext({ colorScheme: 'dark' })
    const tokens = [[owner, ownerToken, 'live-owner'], [first, targetA, 'live-target'], [second, targetB, 'live-target']]
    const peers = []
    let closeMockCamera
    const mockCameraClosed = new Promise(resolve => { closeMockCamera = resolve })
    const revokedTokens = new Set()
    let active = true
    let grants = { can_view_admin: true, tab_monitoring: true, tab_logs: true, tab_camera: true }
    let overrides = {}
    let disconnected = false
    const timings = []

    for (const [context, token, username] of tokens) {
      context.on('page', page => {
        page.on('pageerror', error => console.error(page.url(), error))
        page.on('console', message => {
          if (message.text().includes('[ErrorBoundary]')) console.error(page.url(), message.text())
        })
      })
      await context.addCookies([{ name: 'argus_session', value: token, url: origin, httpOnly: true }])
      await context.addInitScript(({ token, username, theme }) => {
        if (location.protocol !== 'http:') return
        localStorage.setItem('site_theme', theme)
        if (location.search !== '?login=1') {
          localStorage.setItem('auth_token', token)
          localStorage.setItem('current_username', username)
        }
        const Original = window.WebSocket
        window.argusFixtureSockets = []
        window.WebSocket = class extends Original {
          constructor(...args) {
            super(...args)
            if (String(args[0]).endsWith('/ws/access')) {
              window.argusFixtureSockets.push(this)
              this.addEventListener('message', event => {
                if (window.argusFixtureDrop) event.stopImmediatePropagation()
              })
            }
          }
        }
      }, { token, username, theme: context === second ? 'dark' : 'light' })
      await context.route('**/api/**', async route => {
        const path = new URL(route.request().url()).pathname
        if (path === permissionsPath && !real) {
          const root = token === ownerToken
          return route.fulfill({ json: root || (active && !revokedTokens.has(token)) ? {
            authenticated: true, username, full_name: username, role: root ? 'root' : role,
            is_admin: true, is_superadmin: root, permissions: root ? ROLE_PRESETS.root : { ...grants, ...overrides },
          } : { authenticated: false } })
        }
        if (path === '/api/v1/time') {
          return route.fulfill({ json: { utc: new Date().toISOString(), timezone: 'Europe/Moscow' } })
        }
        if (path === '/api/v1/colors/faculties' || path === '/api/v1/schedule/calendar') return route.fulfill({ json: [] })
        if (path === '/api/v1/references/all') {
          return route.fulfill({ json: { teachers: [], groups: [], faculties: [], variants: [] } })
        }
        if (path === '/api/v1/admin/config') {
          return route.fulfill({ json: { camera_source: '0', camera_similarity_threshold: 0.45 } })
        }
        if (path === '/api/v1/admin/health-status') return route.fulfill({ status: 503, json: {} })
        if (path === '/api/v1/kiosk/biometrics/status') return route.fulfill({ json: [] })
        if (path === '/api/v1/kiosk/admin/video-feed') {
          return route.fulfill({ contentType: 'image/gif', body: Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64') })
        }
        if (path === '/api/v1/admin/resource-status') {
          return route.fulfill({ json: { status: 'unavailable', sample: null } })
        }
        if (real && (path === permissionsPath || path.startsWith('/api/v1/admin/access-control/')
          || path === '/api/v1/admin/users/live-target')) return route.continue()
        return route.fulfill({ json: {} })
      })
      if (!real) await context.routeWebSocket('**/api/v1/kiosk/admin/ws', socket => socket.onClose(closeMockCamera))
      if (!real) await context.routeWebSocket('**' + accessPath, socket => {
        (token === ownerToken ? [] : peers).push(socket)
        if (!disconnected) socket.send('{"type":"access"}')
      })
    }

    async function operation(path, data, change) {
      if (real) {
        const response = await owner.request.post(origin + path, { data })
        assert.equal(response.status(), 200, await response.text())
      } else {
        change()
        for (const socket of peers) socket.send('{"type":"access"}')
      }
      return performance.now()
    }
    const rootPage = await owner.newPage()
    await rootPage.goto(origin + '/admin')
    await rootPage.getByRole('heading', { name: 'Главная' }).waitFor()
    const cameraTab = await first.newPage()
    const logTab = await first.newPage()
    const otherDevice = await second.newPage()
    const videoTab = await first.newPage()
    const cameraClosed = real
      ? videoTab.waitForEvent('websocket', { predicate: socket => socket.url().endsWith('/kiosk/admin/ws') })
        .then(socket => socket.waitForEvent('close'))
      : mockCameraClosed
    await cameraTab.goto(origin + '/admin/monitoring')
    await logTab.goto(origin + '/admin/logs')
    await otherDevice.goto(origin + '/admin/monitoring')
    await videoTab.goto(origin + '/admin/cameras')
    await videoTab.getByRole('heading', { name: 'Камеры и биометрия', exact: true }).waitFor({ timeout: 5000 }).catch(async error => {
      console.error(videoTab.url(), await videoTab.locator('body').innerText())
      throw error
    })
    await videoTab.getByRole('img', { name: 'Камера терминала' }).waitFor({ timeout: 5000 })
    const targets = [cameraTab, logTab, otherDevice, videoTab]
    await cameraTab.getByRole('heading', { name: 'Мониторинг', exact: true }).waitFor()
    await logTab.getByRole('heading', { name: 'Системные логи', exact: true }).waitFor()
    await otherDevice.getByRole('heading', { name: 'Мониторинг', exact: true }).waitFor()
    assert.equal(await otherDevice.locator('html').evaluate(node => node.classList.contains('dark')), true)
    assert.equal(await cameraTab.locator('html').evaluate(node => node.classList.contains('dark')), false)
    for (const page of targets) {
      await page.waitForFunction(() => window.argusFixtureSockets[0]?.readyState === WebSocket.OPEN)
      assert.equal(await page.evaluate(() => window.argusFixtureSockets.length), 1)
    }

    async function applyBulk(perms) {
      const body = { operation: 'permissions', usernames: ['live-target'], permissions: perms }
      if (!real) return operation('', body, () => { overrides = { ...overrides, ...perms } })
      const route = '/api/v1/admin/access-control/bulk/'
      const preview = await owner.request.post(origin + route + 'preview', { data: body })
      assert.equal(preview.status(), 200, await preview.text())
      return operation(route + 'apply', { ...body, revision: (await preview.json()).revision })
    }
    const started = await applyBulk({ tab_monitoring: false })
    await Promise.all([cameraTab, otherDevice].map(async (page, index) => {
      await page.getByText(revoked, { exact: true }).waitFor({ timeout: 5000 })
      timings.push(Math.max(0, performance.now() - started))
      await page.waitForURL(origin + '/admin')
      assert.equal(await page.getByRole('link', { name: 'Мониторинг' }).count(), 0)
      if (process.env.ARGUS_LIVE_SCREENSHOTS) {
        await page.getByRole('heading', { name: 'Версия АРГУСа' }).waitFor()
        await page.screenshot({
          path: join(process.env.ARGUS_LIVE_SCREENSHOTS, `stage-004-live-${index ? 'dark' : 'light'}-revoked.png`),
          animations: 'disabled',
        })
      }
    }))
    await logTab.getByRole('heading', { name: 'Системные логи', exact: true }).waitFor()
    await rootPage.getByRole('link', { name: 'Мониторинг' }).waitFor()

    const rolePermissions = { can_view_admin: true, tab_monitoring: true, tab_logs: false, tab_audit: true }
    if (real) {
      const response = await owner.request.put(origin + '/api/v1/admin/access-control/roles/' + role, {
        data: { name: 'Live fixture', permissions: rolePermissions },
      })
      assert.equal(response.status(), 200, await response.text())
    } else await operation('', {}, () => { grants = rolePermissions })
    await logTab.getByText(revoked, { exact: true }).waitFor()
    await logTab.getByRole('link', { name: 'Журнал аудита' }).waitFor()
    await videoTab.getByText(revoked, { exact: true }).waitFor()
    await cameraClosed
    assert.equal(await videoTab.getByRole('img', { name: 'Камера терминала' }).count(), 0)

    if (!real) {
      disconnected = true
      for (const socket of peers.splice(0)) socket.close({ code: 4000 })
      overrides.tab_monitoring = true
      // The reconnect path sends an initial invalidation even if an event was missed.
      await cameraTab.waitForFunction(() => window.argusFixtureSockets.length > 1)
      for (const socket of peers) socket.send('{"type":"access"}')
    } else {
      await cameraTab.evaluate(() => window.argusFixtureSockets[0].close(4000))
      await applyBulk({ tab_monitoring: true })
      await cameraTab.waitForFunction(() => window.argusFixtureSockets.length > 1)
    }
    await cameraTab.getByRole('link', { name: 'Мониторинг' }).waitFor()

    // While the access channel is unavailable, the existing HTTP focus check still applies.
    await cameraTab.evaluate(() => { window.argusFixtureDrop = true })
    await applyBulk({ tab_monitoring: false })
    await cameraTab.evaluate(() => window.dispatchEvent(new Event('focus')))
    await cameraTab.getByRole('link', { name: 'Мониторинг' }).waitFor({ state: 'hidden' })
    await cameraTab.evaluate(() => { window.argusFixtureDrop = false })

    const updatePath = '/api/v1/admin/users/live-target'
    if (real) {
      const result = await owner.request.put(origin + updatePath, { data: { is_active: false } })
      assert.equal(result.status(), 200, await result.text())
    } else await operation('', {}, () => { active = false; revokedTokens.add(targetA); revokedTokens.add(targetB) })
    for (const page of targets) {
      await page.waitForFunction(() => location.search === '?login=1' && localStorage.getItem('auth_token') === null)
      await page.getByRole('heading', { name: 'Вход в систему' }).waitFor()
      await page.getByText(revoked, { exact: true }).waitFor()
    }
    if (real) {
      const result = await owner.request.put(origin + updatePath, { data: { is_active: true } })
      assert.equal(result.status(), 200, await result.text())
      for (const token of [targetA, targetB]) {
        const old = await browser.newContext({ extraHTTPHeaders: { Authorization: 'Bearer ' + token } })
        assert.equal((await (await old.request.get(origin + permissionsPath)).json()).authenticated, false)
        await old.close()
      }
    } else {
      active = true
      assert.equal(revokedTokens.size, 2)
    }
    console.log('ARGUS_LIVE_MS', JSON.stringify({ real: Boolean(real), times: timings.map(value => +value.toFixed(1)) }))
    assert.ok(timings.every(value => value < 1000), String(timings))
    for (const [context] of tokens) await context.close()
  }, { port: 4179, proxy: real ? { '/api': { target: real, ws: true } } : undefined })
})
