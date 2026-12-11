import assert from 'node:assert/strict'
import { test } from 'node:test'
import { browserHarness } from '../sandbox/browserSupport.mjs'
import { ROLE_PRESETS } from '../../src/components/admin/userRolePresets.ts'

const clock = { utc: '2026-12-11T13:00:00Z', timezone: 'Europe/Moscow', version: '2.2.6.4' }
const root = {
  authenticated: true, username: 'admin-fixture', full_name: 'Тестовый администратор',
  role: 'root', is_admin: true, is_superadmin: true, permissions: ROLE_PRESETS.root,
}
const health = {
  timestamp: clock.utc,
  database: { status: 'connected' },
  ad_ldap: { reachable: true },
  camera_rtsp: { camera_connected: true },
  disk: { used_pct: 25, free_gb: 75, total_gb: 100 },
  errors_count: 2, warnings_count: 1, recent_errors: [],
}

test('Admin 2.0 routes, isolated tabs, permission recheck and session lifecycle', { timeout: 60000 }, async () => {
  await browserHarness(async (browser, origin) => {
    const context = await browser.newContext({ viewport: { width: 1024, height: 768 } })
    context.setDefaultTimeout(7500)
    let identity = root
    const requests = []
    const errors = []
    let closeSocket
    const closedSocket = new Promise(resolve => { closeSocket = resolve })
    context.on('page', page => {
      page.on('pageerror', error => errors.push(error.message))
      page.on('request', request => requests.push(new URL(request.url()).pathname))
    })
    await context.routeWebSocket('**/api/v1/admin/ws/logs', socket => {
      assert.equal(new URL(socket.url()).search, '')
      socket.send(JSON.stringify({ type: 'INIT_LOGS', logs: [
        { level: 'INFO', message: 'Fixture log', timestamp: clock.utc },
      ] }))
      socket.onClose(closeSocket)
    })
    await context.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname
      const fixtures = {
        '/api/v1/admin/me/permissions': identity,
        '/api/v1/admin/game-restrictions': { rules: [], timezone: clock.timezone, server_now: clock.utc },
        '/api/v1/admin/users/count': { count: 5000 },
        '/api/v1/admin/health-status': health,
        '/api/v1/admin/users': [{
          id: 1, username: 'fixture-user', role: 'user', full_name: 'Пользователь Пример',
          is_active: true, is_superadmin: false, permissions: ROLE_PRESETS.user,
          created_at: clock.utc, added_by: 'LDAP',
        }],
        '/api/v1/admin/security/config': { ad_server: 'ad.example.test', ad_domain: 'example.test' },
        '/api/v1/admin/database/config': { host: 'pg.example.test', port: 5432, db_name: 'argus', user: 'argus' },
        '/api/v1/admin/kiosk-clients': { active_clients: 2 },
        '/api/v1/admin/config': { carousel_interval: 6, camera_source: '0', camera_similarity_threshold: 0.45 },
        '/api/v1/admin/monitoring': {},
        '/api/v1/time': clock,
        '/api/v1/references/all': { teachers: [], groups: [], faculties: [], variants: [] },
        '/api/v1/db/tables': [],
      }
      await route.fulfill({ json: fixtures[path] ?? [] })
    })
    const main = await context.newPage()
    await main.goto(origin)
    assert.ok(!requests.some(path => /Admin(Page|Panel|Overview)-/.test(path)))
    await main.evaluate(identity => {
      localStorage.setItem('auth_token', 'browser-test-token')
      localStorage.setItem('current_username', identity.username)
      localStorage.setItem('user_role', 'admin')
      localStorage.setItem('exact_role', identity.role)
      localStorage.setItem('is_superadmin', 'true')
    }, root)
    await main.reload()
    await main.getByRole('button', { name: root.username, exact: true }).click()
    const popup = main.waitForEvent('popup')
    await main.getByRole('link', { name: 'Административный центр' }).click()
    const admin = await popup
    await admin.getByRole('heading', { name: 'Главная', exact: true }).waitFor()
    await admin.getByText('2.2.6.4', { exact: true }).waitFor()
    await admin.getByText('75 ГБ свободно из 100 ГБ').waitFor()
    assert.equal(new URL(admin.url()).pathname, '/admin')
    assert.equal(new URL(admin.url()).search, '')
    assert.equal(main.url(), origin + '/')
    assert.ok(!requests.includes('/api/v1/admin/users'))
    assert.ok(!requests.includes('/api/v1/admin/security/config'))
    for (const width of [1024, 1366, 1920]) {
      await admin.setViewportSize({ width, height: width === 1920 ? 1080 : 768 })
      assert.ok(await admin.evaluate(() => document.documentElement.scrollWidth === innerWidth))
    }
    await admin.getByRole('button', { name: 'Свернуть меню' }).click()
    await admin.getByRole('link', { name: 'Пользователи, роли и права' }).click()
    await admin.getByText('fixture-user', { exact: true }).waitFor()
    const userSearch = admin.getByPlaceholder('Поиск по логину или ФИО')
    await userSearch.fill('unknown-user')
    await admin.getByText('fixture-user', { exact: true }).waitFor({ state: 'hidden' })
    await userSearch.fill('Пользователь Пример')
    await admin.getByText('fixture-user', { exact: true }).waitFor()
    assert.equal(new URL(admin.url()).pathname, '/admin/users')
    await admin.goBack()
    await admin.getByRole('heading', { name: 'Главная', exact: true }).waitFor()
    await admin.goForward()
    await admin.getByText('fixture-user', { exact: true }).waitFor()
    await admin.goto(origin + '/admin/roles')
    await admin.getByText('fixture-user', { exact: true }).waitFor()

    await admin.goto(origin + '/admin/settings')
    await admin.locator('input').filter({ visible: true }).first().waitFor()
    await admin.waitForFunction(() => [...document.querySelectorAll('input')].some(input => input.value === 'ad.example.test'))
    for (const [path, title] of [
      ['schedule', 'Расписание'], ['sync', 'Импорт и синхронизация'], ['screens', 'Информационные табло'],
      ['cameras', 'Камеры и биометрия'], ['monitoring', 'Мониторинг'], ['database', 'База данных'],
      ['audit', 'Журнал аудита'], ['access', 'Ограничения доступа и игр'],
    ]) {
      assert.equal((await admin.goto(origin + '/admin/' + path)).status(), 200)
      await admin.getByRole('heading', { level: 1, name: title, exact: true }).waitFor()
    }
    await admin.goto(origin + '/admin/sessions')
    await admin.getByRole('alert').getByText('Этот раздел не подключён.').waitFor()
    assert.equal(await admin.getByRole('link', { name: 'Активные сессии' }).count(), 0)
    await admin.goto(origin + '/admin/logs')
    await admin.getByText('Fixture log').waitFor()
    await admin.getByRole('link', { name: 'Главная' }).click()
    await admin.getByRole('heading', { name: 'Главная', exact: true }).waitFor()
    await closedSocket

    identity = { ...root, role: 'admin', is_superadmin: false, permissions: { ...ROLE_PRESETS.admin, tab_audit: false } }
    await admin.goto(origin + '/admin/audit')
    await admin.getByRole('alert').getByText('У вашей учётной записи нет доступа к этому разделу.').waitFor()
    assert.equal(await admin.getByRole('link', { name: 'Журнал аудита' }).count(), 0)
    identity = root
    await admin.reload()
    await admin.getByRole('heading', { name: 'Журнал аудита', exact: true }).waitFor()
    identity = { ...root, role: 'user', permissions: ROLE_PRESETS.user }
    await admin.evaluate(() => window.dispatchEvent(new Event('focus')))
    await admin.getByText('У вашей учётной записи нет доступа к администрированию.').waitFor()
    identity = { authenticated: false }
    await admin.evaluate(() => window.dispatchEvent(new Event('focus')))
    await admin.getByText('Сессия завершена. Войдите в АРГУС.').waitFor()
    identity = root
    await admin.reload()
    await admin.getByRole('heading', { name: 'Журнал аудита', exact: true }).waitFor()
    await main.bringToFront()
    await main.getByRole('button', { name: root.username, exact: true }).click()
    await main.getByRole('button', { name: 'Выйти из системы', exact: true }).click()
    await admin.getByText('Сессия завершена. Войдите в АРГУС.').waitFor()
    assert.deepEqual(errors, [])
    await context.close()
  })
})
