import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdir } from 'node:fs/promises'
import { browserHarness } from '../sandbox/browserSupport.mjs'

const date = '2026-12-13T08:29:00Z'
const names = [
  'Вероника Воронова', 'Сергей Макаров', 'Анна Соколова', 'Дмитрий Орлов',
  'Мария Кузнецова', 'Иван Громов', 'Елена Новикова', 'Олег Лебедев',
]
const items = names.map((full_name, index) => ({
  full_name, public_id: '13aa1000-affb-40ef-a024-0242ac12000' + index,
  username: ['v.voronova', 's.makarov', 'a.sokolova', 'd.orlov', 'm.kuznecova', 'i.gromov', 'e.novikova', 'o.lebedev'][index],
  role: ['root', 'admin', 'laborant', 'user'][index % 4],
  login_ip: '192.0.2.' + (10 + index), last_ip: '192.0.2.' + (10 + index),
  created_at: date, expires_at: '2026-12-20T08:29:00Z',
  last_activity_at: index === 4 ? null : '2026-12-13T09:34:00Z',
  client_os: 'Windows', client_browser: 'Chrome', own: index === 0,
  state: index < 4 ? 'online' : 'offline', inactive: index > 4,
  modules: [['admin/sessions'], ['schedule', 'journal'], ['kafedra'], ['games']][index] ?? [],
  tabs: [1, 2, 1, 1][index] ?? 0,
}))
const totals = { online_users: 4, online_tabs: 5, inactive_sessions: 3, valid_sessions: 8 }

test('session manager layout, server filters, drawer and access revocation', { timeout: 90000 }, async () => {
  await browserHarness(async (browser, origin) => {
    const screenshots = process.env.ARGUS_SESSION_SCREENSHOTS
    if (screenshots) await mkdir(screenshots, { recursive: true })
    for (const theme of ['light', 'dark']) {
      const context = await browser.newContext()
      let identity = {
        authenticated: true, username: 'v.voronova', full_name: names[0], role: 'root', permissions: {},
      }
      let live
      await context.routeWebSocket('**/admin/ws/access', socket => {
        live = socket
        socket.send('{"type":"access"}')
      })
      await context.addInitScript(value => localStorage.setItem('site_theme', value), theme)
      await context.route('**/api/**', route => {
        const { pathname, searchParams } = new URL(route.request().url())
        if (pathname === '/api/v1/admin/me/permissions') return route.fulfill({ json: identity })
        if (pathname === '/api/v1/time') return route.fulfill({ json: { utc: date, timezone: 'Europe/Moscow', version: '2.2.6.8' } })
        if (pathname.endsWith('/sessions')) {
          const search = searchParams.get('search')?.toLowerCase() || ''
          const rows = items.filter(row => row.full_name.toLowerCase().includes(search))
          return route.fulfill({ json: { items: rows, total: rows.length, totals } })
        }
        if (pathname.endsWith('/history')) return route.fulfill({ json: [{ event: 'login', happened_at: date, actor: null }] })
        return route.fulfill({ json: {} })
      })
      const page = await context.newPage()
      await page.goto(origin + '/admin/sessions')
      await page.getByRole('heading', { name: 'Сессии', exact: true }).waitFor()
      await page.getByText('Текущая сессия', { exact: false }).waitFor()
      for (const width of [1024, 1366, 1920]) {
        await page.setViewportSize({ width, height: width === 1920 ? 1080 : 768 })
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
        assert.equal(await page.locator('html').evaluate(node => node.classList.contains('dark')), theme === 'dark')
        if (screenshots) {
          await page.screenshot({
            path: screenshots + '/stage-005-' + theme + '-' + width + '.png', animations: 'disabled', fullPage: true,
          })
        }
      }
      const result = page.waitForRequest(request => new URL(request.url()).searchParams.get('search') === 'Макаров')
      await page.getByRole('textbox', { name: 'Поиск' }).fill('Макаров')
      assert.equal(new URL((await result).url()).searchParams.get('size'), '25')
      await page.getByRole('button', { name: names[0] }).waitFor({ state: 'detached' })
      await page.getByRole('button', { name: names[1] }).click()
      const drawer = page.getByRole('dialog', { name: 'Карточка сессии' })
      await drawer.getByText('ОС (со слов клиента)', { exact: true }).waitFor()
      await drawer.getByText(/Авторизация$/).last().waitFor()
      if (screenshots) await page.screenshot({ path: screenshots + '/stage-005-' + theme + '-drawer.png', animations: 'disabled' })
      await page.keyboard.press('Escape')
      await drawer.waitFor({ state: 'detached' })
      identity = { ...identity, role: 'admin', permissions: { can_view_admin: true, tab_sessions: false } }
      live.send('{"type":"access"}')
      await page.waitForURL(origin + '/admin')
      assert.equal(await page.getByRole('link', { name: 'Сессии', exact: true }).count(), 0)
      await context.close()
    }
  }, { port: 4179 })
})
