import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdir } from 'node:fs/promises'
import { browserHarness } from '../sandbox/browserSupport.mjs'

const date = '2026-12-13T16:00:00Z'
const rules = [
  { id: 21, target: '192.0.2.0/24', network_scope: 'journal', reason: 'Плановая настройка терминалов', enabled: true },
  { id: 22, target: '198.51.100.15/32', network_scope: 'all', reason: 'Вывод оборудования из эксплуатации', enabled: true },
  { id: 23, target: '2001:db8:20::/64', network_scope: 'kafedra', reason: 'Изолированный тестовый сегмент', enabled: false },
  { id: 24, target: '203.0.113.64/26', network_scope: 'games', reason: 'Ограничение на учебное время', enabled: true,
    ends_at: '2099-12-13T20:00:00Z' },
].map(row => ({ ...row, created_at: date, updated_at: date, changed_by: 'network-fixture' }))
const subnets = [
  { id: 1, name: 'Учебный корпус', prefix: '192.0.2.0/24', unit: 'Учебный отдел', enabled: true },
  { id: 2, name: 'Компьютерный класс', prefix: '198.51.100.0/26', unit: 'Кафедра информатики', enabled: true },
  { id: 3, name: 'Испытательный сегмент IPv6', prefix: '2001:db8:20::/64', unit: 'ИТ-служба', enabled: false },
].map(row => ({ ...row, created_at: date, updated_at: date, changed_by: 'network-fixture' }))
const connections = [{ public_id: 'fixture', username: 's.ivanov', full_name: 'Сергей Иванов', ip: '192.0.2.15', created_at: date }]
const range = {
  cidr: '192.0.2.0/24', version: 4, mask: '255.255.255.0', first: '192.0.2.0', last: '192.0.2.255',
  hosts: ['192.0.2.1', '192.0.2.254'], addresses: 256, contains: null,
}
const page = items => ({ items, total: items.length })

test('Network Manager panels, preview, permission revocation and two themes', { timeout: 90000 }, async () => {
  await browserHarness(async (browser, origin) => {
    const screenshots = process.env.ARGUS_NETWORK_SCREENSHOTS
    if (screenshots) await mkdir(screenshots, { recursive: true })
    for (const theme of ['light', 'dark']) {
      const context = await browser.newContext({ locale: 'ru-RU' })
      let user = { authenticated: true, username: 'network-fixture', full_name: 'Администратор сети', role: 'root', permissions: {} }
      let live
      await context.routeWebSocket('**/admin/ws/access', socket => { live = socket; socket.send('{"type":"access"}') })
      await context.addInitScript(value => localStorage.setItem('site_theme', value), theme)
      await context.route('**/api/**', route => {
        const { pathname, searchParams } = new URL(route.request().url())
        const fixtures = {
          '/api/v1/admin/me/permissions': user,
          '/api/v1/time': { utc: date, timezone: 'Europe/Moscow', version: '2.2.6.9' },
          '/api/v1/admin/network/overview': { subnets: 3, rules: 3, connections: 19 },
          '/api/v1/admin/network/tables/subnets': page(subnets),
          '/api/v1/admin/network/tables/rules': page(rules.filter(row => row.target.includes(searchParams.get('search') || ''))),
          '/api/v1/admin/network/subnet-rules': page(rules.slice(0, 1)),
          '/api/v1/admin/network/connections': page(connections),
          '/api/v1/admin/network/tables/history': page([{
            id: 1, action_type: 'NETWORK_RULE_BLOCKED', actor_username: user.username, created_at: date,
            details: { reason: 'Плановая настройка терминалов', revoked_sessions: 0 },
          }]),
          '/api/v1/admin/network/calculate': { ...range, contains: true },
          '/api/v1/admin/network/rules/preview': {
            ...range, scope: 'journal', affected: 4, total_overlaps: 1, overlaps: [{ id: 35, target: '192.0.2.64/26', scope: 'journal' }],
            approval_required: true, self_block: false, own_ip: false, revision: 'ab'.repeat(32),
          },
        }
        return route.fulfill({ json: fixtures[pathname] || {} })
      })
      const tab = await context.newPage()
      await tab.goto(origin + '/admin/network')
      await tab.getByRole('heading', { name: 'Сеть', exact: true }).waitFor()
      await tab.getByRole('button', { name: 'Правила блокировки' }).click()
      await tab.getByRole('button', { name: '192.0.2.0/24', exact: true }).waitFor()
      for (const width of [1024, 1366, 1920]) {
        await tab.setViewportSize({ width, height: width === 1920 ? 1080 : 768 })
        assert.equal(await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
        assert.equal(await tab.locator('html').evaluate(node => node.classList.contains('dark')), theme === 'dark')
        if (screenshots) await tab.screenshot({ path: screenshots + '/stage-006-' + theme + '-' + width + '.png', animations: 'disabled', fullPage: true })
      }
      await tab.getByRole('button', { name: '192.0.2.0/24', exact: true }).click()
      const drawer = tab.getByRole('dialog', { name: 'Сетевое правило' })
      await drawer.getByRole('button', { name: 'Предпросмотр' }).click()
      await drawer.getByRole('heading', { name: 'Предпросмотр блокировки' }).waitFor()
      assert.equal(await drawer.getByRole('button', { name: 'Применить правило' }).isDisabled(), true)
      if (screenshots) await tab.screenshot({ path: screenshots + '/stage-006-' + theme + '-preview.png', animations: 'disabled' })
      await tab.keyboard.press('Escape')

      await tab.getByRole('button', { name: 'Подсети', exact: true }).click()
      await tab.getByRole('button', { name: 'Учебный корпус' }).click()
      await tab.getByRole('link', { name: 'Открыть сессии подсети' }).waitFor()
      await tab.keyboard.press('Escape')
      await tab.getByRole('button', { name: 'Подключения', exact: true }).click()
      await tab.getByRole('link', { name: 'Сергей Иванов' }).waitFor()
      await tab.getByRole('button', { name: 'История изменений' }).click()
      await tab.getByText('Правило применено').waitFor()
      await tab.getByRole('button', { name: 'Калькулятор подсетей' }).click()
      await tab.getByLabel('CIDR или IP').fill('192.0.2.0/24')
      await tab.getByLabel('Проверяемый IP').fill('192.0.2.15')
      await tab.getByRole('button', { name: 'Рассчитать' }).click()
      await tab.getByText('Адрес входит в сеть').waitFor()
      user = { ...user, role: 'admin', permissions: { can_view_admin: true, tab_network: false } }
      live.send('{"type":"access"}')
      await tab.waitForURL(origin + '/admin')
      assert.equal(await tab.getByRole('link', { name: 'Сеть', exact: true }).count(), 0)
      await context.close()
    }
  }, { port: 4184 })
})
