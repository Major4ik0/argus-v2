import assert from 'node:assert/strict'
import { test } from 'node:test'
import { browserHarness } from '../sandbox/browserSupport.mjs'
import { ROLE_PRESETS } from '../../src/components/admin/userRolePresets.ts'

const clock = { utc: '2026-12-11T13:00:00Z', timezone: 'Europe/Moscow', version: '2.2.6.7' }
const root = {
  authenticated: true, username: 'admin-fixture', full_name: 'Тестовый администратор',
  role: 'root', is_admin: true, is_superadmin: true, permissions: ROLE_PRESETS.root,
}
const health = {
  timestamp: clock.utc,
  database: { status: 'connected', latency_ms: 2.8 },
  ad_ldap: { reachable: true, server: 'ad.example.test', domain: 'example.test' },
  camera_rtsp: { camera_connected: true, mode: 'embedded', is_rtsp: true, detector_model: 'InsightFace SCRFD',
    recognizer_model: 'InsightFace ArcFace', enrolled_teachers_count: 21, ws_active_clients: 2 },
  disk: { used_pct: 25, free_gb: 75, total_gb: 100 },
  app_env: 'fixture', errors_count: 2, warnings_count: 1,
  recent_errors: [
    { level: 'ERROR', logger: 'fixture.camera', message: 'Тестовое событие камеры', timestamp: clock.utc },
    { level: 'ERROR', logger: 'fixture.import', message: 'Тестовое событие импорта', timestamp: clock.utc },
    { level: 'WARNING', logger: 'fixture.sync', message: 'Тестовое предупреждение синхронизации', timestamp: clock.utc },
  ],
}

const gib = 1024 ** 3
const fixtureUser = {
  id: 1, username: 'fixture-user', role: 'user', full_name: 'Пользователь Пример',
  is_active: true, is_superadmin: false, permissions: ROLE_PRESETS.user,
  created_at: clock.utc, updated_at: clock.utc, added_by: 'LDAP',
}
const resources = {
  status: 'fresh', age_seconds: 0, version: clock.version,
  sample: {
    host: {
      cpu: { model: 'Intel Xeon Virtual CPU', logical_cores: 8, physical_cores: 4, percent: 24.7, load: [0.82, 0.61, 0.39] },
      memory: { total_bytes: 16 * gib, available_bytes: 3 * gib, used_bytes: 13 * gib, percent: 81.25,
        status: 'warning', swap_total_bytes: 0, swap_used_bytes: 0 },
      os: 'Debian GNU/Linux 12', architecture: 'x86_64', kernel: '6.1.0-amd64', uptime_seconds: 322480,
    },
    container: { os: 'Debian GNU/Linux 12', logical_cores: 4, cpu_quota: { status: 'limited', value: 2.5 },
      memory_limit: { status: 'limited', value: 4 * gib }, memory_used_bytes: 1.8 * gib, memory_percent: 45, memory_status: 'ok' },
    disks: [
      { id: 'data', name: 'Файловая система стенда', mount_point: '/fixture/data', filesystem: 'ext4', total_bytes: 30 * gib,
        used_bytes: 12 * gib, available_bytes: 18 * gib, percent: 40, status: 'ok' },
      { id: 'media', name: 'Хранилище стенда', mount_point: '/fixture/media', filesystem: 'xfs', total_bytes: 50 * gib,
        used_bytes: 46 * gib, available_bytes: 4 * gib, percent: 92, status: 'critical' },
      { id: 'backup', name: 'Резерв стенда', mount_point: '/fixture/backup', filesystem: null, status: 'unavailable' },
    ],
    disk_config_valid: true, app_uptime_seconds: 8050, clock: { ...clock, local: '2026-12-11T16:00:00+03:00' },
  },
}

const cameraFrame = '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="48"><rect width="64" height="48" fill="#334155"/></svg>'
const groupTable = { table_name: 'groupname', display_name: 'Учебные группы', primary_key: 'id', count: 1 }

test('Admin 2.0 routes, isolated tabs, permission recheck and session lifecycle', { timeout: 120000 }, async () => {
  await browserHarness(async (browser, origin) => {
    const context = await browser.newContext({ viewport: { width: 1024, height: 768 } })
    context.setDefaultTimeout(7500)
    let identity = root
    let resourceResponse = resources
    let resourceDenied = false
    let holdPage
    let releaseRequest
    let theme = 'light'
    const openCameraSockets = new Set()
    let kioskConnections = 0
    let cameraClosed
    async function waitForCameraClose() {
      await cameraClosed
      assert.equal(openCameraSockets.size, 0)
    }
    const requests = []
    const errors = []
    let closeSocket
    const closedSocket = new Promise(resolve => { closeSocket = resolve })
    context.on('page', page => {
      page.on('pageerror', error => errors.push(error.message))
      page.on('console', message => {
        if (message.type() === 'error' && message.text().includes('[ErrorBoundary]')) errors.push(message.text())
      })
      page.on('request', request => requests.push(new URL(request.url()).pathname))
    })
    await context.routeWebSocket('**/api/v1/kiosk/admin/ws', () => {})
    await context.routeWebSocket('**/api/v1/admin/ws/logs', socket => {
      assert.equal(new URL(socket.url()).search, '')
      socket.send(JSON.stringify({ type: 'INIT_LOGS', logs: [
        { level: 'INFO', message: 'Fixture log', timestamp: clock.utc },
      ] }))
      socket.onClose(closeSocket)
    })
    await context.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname
      if (path === '/api/v1/admin/users/page') {
        const q = new URL(route.request().url()).searchParams.get('q')?.toLowerCase() || ''
        const items = [fixtureUser].filter(user => user.username.includes(q) || user.full_name.toLowerCase().includes(q))
        return route.fulfill({ json: { items, total: items.length, page: 1, total_pages: 1, limit: 25 } })
      }
      if (path === '/api/v1/admin/users/detail') return route.fulfill({ json: fixtureUser })
      if (path === '/api/v1/admin/resource-status') {
        if (resourceDenied) return route.fulfill({ status: 403, json: { detail: 'Доступ отозван' } })
        if (holdPage && route.request().frame().page() === holdPage) {
          await new Promise(resolve => { releaseRequest = resolve })
          return route.abort().catch(() => {})
        }
        return route.fulfill({ json: resourceResponse })
      }
      if (path === '/api/v1/kiosk/admin/video-feed') {
        return route.fulfill({ contentType: 'image/svg+xml', body: cameraFrame })
      }
      if (path === '/api/v1/admin/settings' && route.request().method() === 'POST') {
        theme = route.request().postDataJSON().site_theme
      }
      const fixtures = {
        '/api/v1/admin/me/permissions': identity,
        '/api/v1/admin/game-restrictions': { rules: [], timezone: clock.timezone, server_now: clock.utc },
        '/api/v1/admin/settings': { site_theme: theme },
        '/api/v1/kiosk/biometrics/status': [{
          teacher_id: 1, full_name: 'Профиль стенда', lastname: 'Профиль',
          cathedra_name: 'Учебный отдел', has_photo: false, visits_today: 1, visits_week: 3,
        }],
        '/api/v1/sync/config': { enabled: true, host: 'sync.example.test', port: 5432, user: 'test', db_name: 'test' },
        '/api/v1/admin/audit': {
          items: [{ id: 1, created_at: clock.utc, actor_username: root.username, actor_role: 'root',
            entity_type: 'kiosk', entity_id: 'screens', action_type: 'KIOSK_RELOAD', details: { summary: 'Запись аудита стенда' } }],
          total: 1, page: 1, total_pages: 1, action_types: ['KIOSK_RELOAD'],
        },
        '/api/v1/db/tables/groupname': {
          ...groupTable, total: 1, page: 1, total_pages: 1, limit: 25,
          columns: [{ name: 'label', type: 'string', raw_type: 'text', nullable: false, is_pk: false }],
          rows: [{ id: 1, label: 'Учебная группа стенда' }],
        },
        '/api/v1/admin/users/count': { count: 5000 },
        '/api/v1/admin/health-status': health,
        '/api/v1/admin/security/config': { ad_server: 'ad.example.test', ad_domain: 'example.test' },
        '/api/v1/admin/database/config': { host: 'pg.example.test', port: 5432, db_name: 'argus', user: 'argus' },
        '/api/v1/admin/kiosk-clients': { active_clients: 2 },
        '/api/v1/admin/config': { carousel_interval: 6, camera_source: '0', camera_similarity_threshold: 0.45 },
        '/api/v1/admin/monitoring': {},
        '/api/v1/time': clock,
        '/api/v1/references/all': { teachers: [], groups: [], faculties: [], variants: [] },
        '/api/v1/db/tables': [groupTable],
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
    await admin.routeWebSocket('**/api/v1/kiosk/admin/ws', socket => {
      kioskConnections++
      openCameraSockets.add(socket)
      cameraClosed = new Promise(resolve => socket.onClose(() => {
        openCameraSockets.delete(socket)
        resolve()
      }))
      socket.send(JSON.stringify({
        event: 'FACE_RECOGNITION', recognized: true, name: 'Профиль стенда', similarity: 0.94,
      }))
    })
    await admin.getByRole('heading', { name: 'Главная', exact: true }).waitFor()
    await admin.getByText('2.2.6.7', { exact: true }).waitFor()
    await admin.getByText('Хранилище стенда').waitFor()
    assert.equal(new URL(admin.url()).pathname, '/admin')
    assert.equal(new URL(admin.url()).search, '')
    assert.equal(main.url(), origin + '/')
    assert.ok(!requests.includes('/api/v1/admin/users'))
    assert.ok(!requests.includes('/api/v1/admin/security/config'))
    for (const width of [1024, 1366, 1920]) {
      await admin.setViewportSize({ width, height: width === 1920 ? 1080 : 768 })
      assert.ok(await admin.evaluate(() => document.documentElement.scrollWidth === innerWidth))
    }
    for (const theme of ['light', 'dark']) {
      if (theme === 'dark') await admin.getByRole('button', { name: 'Включить тёмную тему' }).click()
      for (const [route, name] of [['', 'overview'], ['/monitoring', 'monitoring']]) {
        await admin.goto(origin + '/admin' + route)
        await admin.getByText('Хранилище стенда', { exact: true }).waitFor()
        const heading = route ? 'Проверить службы' : 'Состояние служб'
        await admin.getByText(heading, { exact: true }).waitFor()
        for (const width of [1024, 1366, 1920]) {
          const height = width === 1920 ? 1080 : 768
          await admin.setViewportSize({ width, height })
          assert.ok(await admin.evaluate(() => document.documentElement.scrollWidth === innerWidth))
          if (process.env.ARGUS_MONITORING_SCREENSHOTS && (route || width === 1920)) {
            await admin.screenshot({ fullPage: true, animations: 'disabled', path: new URL(
              `../../../docs/admin-2.0/screenshots/stage-002-${theme}-${name}-${width}x${height}.png`, import.meta.url,
            ).pathname })
          }
        }
      }
    }
    await admin.getByRole('button', { name: 'Включить светлую тему' }).click()
    await admin.goto(origin + '/admin/monitoring')
    const interval = admin.getByRole('combobox', { name: 'Интервал ресурсов' })
    await interval.waitFor()
    assert.deepEqual(await interval.locator('option').allTextContents(), ['5 с', '10 с', '15 с', '30 с'])
    assert.equal(await interval.inputValue(), '5000')
    await admin.getByText('Intel Xeon Virtual CPU').waitFor()
    await admin.getByText('Критический уровень', { exact: true }).waitFor()
    const counts = page => {
      let resources = 0
      let services = 0
      const count = request => {
        if (request.url().endsWith('/resource-status')) resources++
        if (request.url().endsWith('/health-status')) services++
      }
      page.on('request', count)
      return { values: () => [resources, services], stop: () => page.off('request', count) }
    }
    const sibling = await context.newPage()
    const siblingCounts = counts(sibling)
    await sibling.goto(origin + '/admin/monitoring')
    await sibling.getByText('Хранилище стенда', { exact: true }).waitFor()
    assert.deepEqual(siblingCounts.values(), [1, 1])

    await admin.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true })
      document.dispatchEvent(new Event('visibilitychange'))
    })
    const adminCounts = counts(admin)
    resourceResponse = { ...resources, status: 'stale', age_seconds: 22 }
    await sibling.getByText('Показан устаревший снимок ресурсов.').waitFor()
    assert.deepEqual(adminCounts.values(), [0, 0])
    assert.deepEqual(siblingCounts.values(), [2, 1])
    resourceDenied = true
    await sibling.getByRole('combobox', { name: 'Интервал ресурсов' }).selectOption('30000')
    await sibling.getByText('Доступ к показателям отозван.').waitFor()
    assert.equal(await sibling.getByText('Хранилище стенда', { exact: true }).count(), 0)
    resourceDenied = false
    resourceResponse = { ...resources, status: 'unavailable', sample: null }
    await sibling.reload()
    await sibling.getByText('Показатели ресурсов недоступны.').waitFor()

    holdPage = admin
    const inFlight = admin.waitForRequest(request => request.url().endsWith('/resource-status'))
    await admin.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: false })
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await inFlight
    const failed = admin.waitForEvent('requestfailed', { predicate: request => request.url().endsWith('/resource-status') })
    await admin.getByRole('link', { name: 'Главная' }).click()
    await failed
    holdPage = undefined
    releaseRequest?.()
    adminCounts.stop()
    siblingCounts.stop()
    await sibling.close()
    resourceResponse = resources
    await admin.getByRole('heading', { name: 'Главная', exact: true }).waitFor()

    const lightSidebar = await admin.locator('.admin-sidebar').evaluate(node => getComputedStyle(node).backgroundColor)
    async function expectDark(page, expected) {
      await page.waitForFunction(value => document.documentElement.classList.contains('dark') === value, expected)
    }
    await main.getByRole('button', { name: 'Включить тёмную тему' }).click()
    await expectDark(admin, true)
    assert.notEqual(await admin.locator('.admin-sidebar').evaluate(node => getComputedStyle(node).backgroundColor), lightSidebar)
    await admin.reload()
    await expectDark(admin, true)
    await admin.getByRole('heading', { name: 'Главная', exact: true }).waitFor()
    await admin.getByRole('button', { name: 'Включить светлую тему' }).click()
    await expectDark(main, false)
    await admin.getByRole('button', { name: 'Включить тёмную тему' }).click()
    await expectDark(main, true)
    await admin.getByRole('button', { name: 'Свернуть меню' }).click()
    await admin.getByRole('link', { name: 'Пользователи' }).click()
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
    await admin.getByRole('table', { name: 'Матрица разрешений' }).waitFor()
    await admin.goto(origin + '/admin/users')

    await admin.getByRole('button', { name: 'Открыть fixture-user' }).click()
    await admin.getByRole('dialog', { name: 'Карточка пользователя' }).getByRole('combobox', { name: 'Роль', exact: true }).selectOption('root')
    await admin.getByRole('button', { name: 'Сохранить изменения' }).click()
    const rootDialog = admin.getByRole('dialog', { name: /Подтверждение назначения роли ROOT/ })
    await rootDialog.getByPlaceholder('ARGUS-XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX').waitFor()
    assert.equal(await rootDialog.evaluate(node => getComputedStyle(node).colorScheme), 'dark')
    await rootDialog.getByRole('button', { name: 'Отмена' }).click()

    const pages = [
      ['users', 'Пользователи', 'fixture-user'],
      ['roles', 'Роли и шаблоны', 'Основные модули'],
      ['settings', 'LDAP и PostgreSQL', 'Подключение к PostgreSQL (Основная база)'],
      ['schedule', 'Расписание', 'Календарь вариантов расписания (недели)'],
      ['sync', 'Импорт и синхронизация', 'Параметры селективного импорта'],
      ['screens', 'Информационные табло', 'Вариант расписания для табло'],
      ['monitoring', 'Мониторинг', 'Хранилище стенда'],
      ['database', 'База данных', 'Учебная группа стенда'],
      ['audit', 'Журнал аудита', 'Запись аудита стенда'],
      ['access', 'Ограничения доступа и игр', 'Новый запрет'],
      ['logs', 'Системные логи', 'Fixture log'],
    ]
    for (const [visit, dark] of [true, false].entries()) {
      await expectDark(admin, dark)
      for (const [path, title, content] of pages) {
        assert.equal((await admin.goto(origin + '/admin/' + path)).status(), 200)
        await admin.getByRole('heading', { level: 1, name: title, exact: true }).waitFor()
        await admin.getByText(content, { exact: true }).first().waitFor()
        assert.deepEqual(errors, [], path)
        assert.equal(openCameraSockets.size, 0)
        assert.equal(kioskConnections, visit)
      }
      await admin.goto(origin + '/admin/settings')
      const host = admin.locator('input').filter({ visible: true }).first()
      await host.waitFor()
      await admin.waitForFunction(() => [...document.querySelectorAll('input')].some(input => input.value === 'ad.example.test'))
      const scheme = await host.evaluate(node => getComputedStyle(node).colorScheme)
      assert.equal(scheme, dark ? 'dark' : 'normal')

      await admin.getByRole('link', { name: 'Камеры и биометрия' }).click()
      await admin.getByRole('heading', { name: 'Картотека биометрических профилей преподавателей' }).waitFor()
      await admin.getByRole('row').getByText('Профиль стенда', { exact: true }).waitFor()
      await admin.getByText('Лицо: Профиль стенда', { exact: true }).waitFor()
      const stream = admin.getByRole('img', { name: 'Камера терминала' })
      await stream.evaluate(image => image.decode())
      assert.equal(openCameraSockets.size, 1)
      assert.equal(kioskConnections, visit + 1)
      await admin.getByRole('link', { name: 'Главная' }).click()
      await stream.waitFor({ state: 'detached' })
      await admin.getByRole('heading', { name: 'Главная', exact: true }).waitFor()
      await waitForCameraClose()
      if (dark) await admin.getByRole('button', { name: 'Включить светлую тему' }).click()
    }
    for (const path of ['sessions', 'network']) {
      await admin.goto(origin + '/admin/' + path)
      await admin.getByRole('alert').getByText('Этот раздел не подключён.').waitFor()
    }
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
    await admin.waitForURL(origin + '/')
    await admin.getByRole('alert').getByText('Доступ отозван администратором').waitFor()
    await admin.goto(origin + '/admin/audit')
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
