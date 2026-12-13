import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { ROLE_PRESETS } from '../../src/components/admin/userRolePresets.ts'
import { browserHarness } from '../sandbox/browserSupport.mjs'

const output = fileURLToPath(new URL('../../../docs/assets/screenshots/', import.meta.url))
const utc = '2026-12-10T07:30:00Z'
const clock = { utc, local: '2026-12-10T10:30:00+03:00', timezone: 'Europe/Moscow', version: '2.2.6.9' }
const names = ['Анна Соколова', 'Сергей Макаров', 'Елена Новикова', 'Дмитрий Орлов', 'Мария Кузнецова', 'Иван Громов', 'Вера Литвинова']
const subjects = ['Прикладная математика', 'Информационные системы', 'Анализ данных', 'Алгоритмы', 'Моделирование', 'Программирование']
const teachers = names.map((full_name, i) => ({ id: i + 1, full_name }))
const lessons = teachers.flatMap(teacher => Array.from({ length: 16 }, (_, i) => ({
  schedule_id: teacher.id * 100 + i, teacher_id: teacher.id, teacher_name: teacher.full_name,
  event_date: '2026-12-' + String(i + 1).padStart(2, '0'), pair_index: (teacher.id + i) % 4,
  course_title: subjects[(teacher.id + i) % subjects.length], course_alias: subjects[(teacher.id + i) % subjects.length],
  room_name: 'А-' + (201 + i % 8), group_name: 'ИС-' + (31 + teacher.id % 3),
  event_type: i % 3 ? 'Практика' : 'Лекция', faculty_id: i % 3 + 1,
  faculty_color: ['#bae6fd', '#a5f3fc', '#c7d2fe'][i % 3],
})))
const root = { ...ROLE_PRESETS.root, tab_sessions: true, can_manage_sessions: true, tab_network: true, can_manage_network: true }
const identity = { authenticated: true, username: 'admin-demo', full_name: 'Администратор стенда', role: 'root', is_superadmin: true, permissions: root }
const roles = [['root', 'ROOT'], ['admin', 'Администратор'], ['laborant', 'Диспетчер'], ['user', 'Пользователь']].map(([id, name], i) => ({
  id, name, permissions: id === 'root' ? root : ROLE_PRESETS[id], system: true, assigned: i * 6 + 1,
})).concat({ id: 'monitor-demo', name: 'Оператор мониторинга', permissions: { can_view_admin: true, tab_monitoring: true }, assigned: 3, system: false })
const users = names.map((full_name, i) => ({
  id: i + 1, username: 'demo-' + (i + 1), full_name, role: roles[i % 4].id,
  is_active: i !== 5, created_at: utc, updated_at: utc, last_login_at: utc, added_by: 'LDAP',
}))
const sessions = users.map((user, i) => ({
  public_id: '13aa1000-affb-40ef-a024-0242ac12000' + i,
  username: user.username, full_name: user.full_name, role: user.role,
  login_ip: '192.0.2.' + (10 + i), last_ip: '192.0.2.' + (10 + i),
  created_at: utc, expires_at: '2026-12-17T17:00:00Z', last_activity_at: utc,
  client_os: 'Linux', client_browser: 'Chromium', own: i === 0, state: i < 4 ? 'online' : 'offline',
  inactive: i > 4, tabs: i < 4 ? 1 : 0, modules: [['admin/sessions'], ['schedule', 'journal'], ['kafedra'], ['schedule']][i] ?? [],
}))
const network = [
  { id: 1, target: '192.0.2.0/28', network_scope: 'journal', reason: 'Настройка терминалов', enabled: true },
  { id: 2, target: '198.51.100.15/32', network_scope: 'all', reason: 'Вывод оборудования из эксплуатации', enabled: true },
  { id: 3, target: '2001:db8:20::/64', network_scope: 'kafedra', reason: 'Тестовый сегмент', enabled: false },
].map(row => ({ ...row, created_at: utc, updated_at: utc, changed_by: 'admin-demo' }))
const gib = 2 ** 30
const health = {
  timestamp: utc, database: { status: 'connected', latency_ms: 2.8 },
  ad_ldap: { reachable: true, server: 'ldap.example.test', domain: 'example.test' },
  camera_rtsp: { camera_connected: true, mode: 'embedded', is_rtsp: true, detector_model: 'InsightFace SCRFD',
    recognizer_model: 'InsightFace ArcFace', enrolled_teachers_count: 7, ws_active_clients: 2 },
  disk: { used_pct: 32, free_gb: 68, total_gb: 100 }, app_env: 'fixture', errors_count: 0, warnings_count: 0, recent_errors: [],
}
const resources = {
  status: 'fresh', age_seconds: 0, version: clock.version,
  sample: {
    host: {
      cpu: { model: 'Виртуальный CPU', logical_cores: 4, physical_cores: 2, percent: 16.4, load: [.62, .55, .4] },
      memory: { total_bytes: 8 * gib, available_bytes: 5 * gib, used_bytes: 3 * gib, percent: 37.5,
        status: 'ok', swap_total_bytes: 0, swap_used_bytes: 0 },
      os: 'Linux · стенд', architecture: 'x86_64', kernel: '6.x', uptime_seconds: 258000,
    },
    container: { os: 'Debian GNU/Linux', logical_cores: 4, cpu_quota: { status: 'limited', value: 1.5 },
      memory_limit: { status: 'limited', value: 3 * gib }, memory_used_bytes: 0.6 * gib, memory_percent: 20, memory_status: 'ok' },
    disks: [{ id: 'demo', name: 'Хранилище стенда', mount_point: '/fixture/data', filesystem: 'ext4', total_bytes: 100 * gib,
      used_bytes: 32 * gib, available_bytes: 68 * gib, percent: 32, status: 'ok' }],
    disk_config_valid: true, app_uptime_seconds: 12700, clock,
  },
}

await mkdir(output, { recursive: true })
await browserHarness(async (browser, origin) => {
  for (const theme of ['light', 'dark']) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: theme, locale: 'ru-RU' })
    await context.addInitScript(activeTheme => {
      Object.entries({ site_theme: activeTheme, auth_token: 'fixture-session', current_username: 'admin-demo',
        user_role: 'admin', exact_role: 'root', is_superadmin: 'true', argus_admin_sidebar: 'collapsed' })
        .forEach(([key, value]) => localStorage.setItem(key, value))
    }, theme)
    await context.routeWebSocket('**/ws', () => {})
    await context.routeWebSocket('**/admin/ws/access', socket => socket.send('{"type":"access"}'))
    const responses = {
      '/api/v1/time': clock, '/api/v1/admin/settings': { site_theme: theme },
      '/api/v1/admin/me/permissions': identity, '/api/v1/admin/users/count': { count: 48 },
      '/api/v1/admin/health-status': health, '/api/v1/admin/resource-status': resources,
      '/api/v1/admin/users/page': { items: users, total: users.length, page: 1, total_pages: 1, limit: 25 },
      '/api/v1/admin/access-control': { roles, templates: [], protected: ['tab_security', 'can_manage_network'] },
      '/api/v1/admin/sessions': { items: sessions, total: sessions.length, totals: { online_users: 4, online_tabs: 4, inactive_sessions: 2, valid_sessions: 7 } },
      '/api/v1/admin/network/overview': { subnets: 3, rules: 2, connections: sessions.length },
      '/api/v1/admin/network/tables/rules': { items: network, total: network.length },
      '/api/v1/references/all': { teachers, groups: [], faculties: [], variants: [] },
      '/api/v1/schedule/calendar': lessons,
      '/api/v1/colors/faculties': [
        { idfaculty: 1, color: '#bae6fd', faculty: 'Информационные системы' },
        { idfaculty: 2, color: '#a5f3fc', faculty: 'Прикладная математика' },
        { idfaculty: 3, color: '#c7d2fe', faculty: 'Инженерный факультет' },
      ],
      '/api/v1/kiosk/settings': { start_day_mode: 'today', carousel_interval: 6 },
    }
    await context.route('**/api/**', route => route.fulfill({ json: responses[new URL(route.request().url()).pathname] ?? [] }))
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.clock.setFixedTime(new Date(utc))
    const scenes = [
      ['schedule', '/', () => page.getByText('Прикладная математика', { exact: true }).first()],
      ['overview', '/admin', () => page.getByText('Состояние служб', { exact: true })],
      ['users', '/admin/users', () => page.getByText(names[0], { exact: true })],
      ['access', '/admin/roles', () => page.getByRole('columnheader', { name: /Оператор мониторинга/ })],
      ['sessions', '/admin/sessions', () => page.getByText('Текущая сессия', { exact: false })],
      ['monitoring', '/admin/monitoring', () => page.getByText('Виртуальный CPU', { exact: true })],
      ['network', '/admin/network', () => page.getByRole('button', { name: '192.0.2.0/28', exact: true })],
    ]
    for (const [file, route, target] of scenes) {
      await page.goto(origin + route)
      if (file === 'network') await page.getByRole('button', { name: 'Правила блокировки' }).click()
      await target().waitFor({ timeout: 10000 })
      assert.equal(await page.locator('html').evaluate(node => node.classList.contains('dark')), theme === 'dark')
      await page.screenshot({ path: output + file + '-' + theme + '.png', animations: 'disabled' })
      console.log(theme, file)
    }
    assert.deepEqual(errors, [])
    await context.close()
  }
}, { port: 4191 })
