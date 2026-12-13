import assert from 'node:assert/strict'
import { test } from 'node:test'
import { browserHarness } from '../sandbox/browserSupport.mjs'
import { ROLE_PRESETS } from '../../src/components/admin/userRolePresets.ts'

const clock = { utc: '2026-12-11T13:00:00Z', timezone: 'Europe/Moscow', version: '2.2.6.7' }
const root = {
  authenticated: true, username: 'admin-fixture', full_name: 'Тестовый администратор',
  role: 'root', is_admin: true, is_superadmin: true, permissions: ROLE_PRESETS.root,
}
const names = { root: 'ROOT', admin: 'Администратор', laborant: 'Диспетчер', user: 'Пользователь' }
const roles = Object.entries(names).map(([id, name], index) => ({
  id, name, permissions: ROLE_PRESETS[id], system: true, assigned: [2, 4, 8, 24][index],
})).concat({
  id: 'role_fixture', name: 'Оператор мониторинга', description: 'Проверяет состояние служб',
  permissions: { can_view_admin: true, tab_monitoring: true }, assigned: 3, system: false,
})
const templates = [{
  id: 'tpl_fixture', name: 'Диагностика смены', description: 'Разрешения мониторинга и чтения аудита',
  permissions: { tab_monitoring: true, tab_audit: true }, system: false,
}]
const directory = Array.from({ length: 28 }, (_, id) => ({
  id: id + 1, username: `test-user-${id + 1}`, full_name: `Синтетический пользователь ${id + 1}`, role: 'user',
  is_active: true, last_login_at: clock.utc,
}))

test('role matrix, templates, reviewed bulk changes and protected configuration dialogs', { timeout: 90000 }, async () => {
  await browserHarness(async (browser, origin) => {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 } })
    context.setDefaultTimeout(7500)
    await context.addInitScript(() => localStorage.setItem('auth_token', 'browser-test-token'))
    const page = await context.newPage()
    let identity = root
    const saved = []
    const requests = []
    const pageErrors = []
    page.on('pageerror', error => pageErrors.push(error.message))
    await context.route('**/api/**', async route => {
      const url = new URL(route.request().url())
      const path = url.pathname
      const method = route.request().method()
      requests.push([method, path])
      if (path === '/api/v1/admin/access-control') {
        return route.fulfill({ json: { roles, templates, protected: ['tab_security'] } })
      }
      if (path === '/api/v1/admin/access-control/roles' && method === 'POST') {
        const input = route.request().postDataJSON()
        roles.push({ id: 'role_new_fixture', system: false, assigned: 0, ...input })
        return route.fulfill({ status: 201, json: roles.at(-1) })
      }
      if (path === '/api/v1/admin/access-control/templates/tpl_fixture/copy' && method === 'POST') {
        templates.push({ ...templates[0], id: 'tpl_copy', ...route.request().postDataJSON() })
        return route.fulfill({ status: 201, json: templates.at(-1) })
      }
      if (path === '/api/v1/admin/users/page') {
        const limit = Number(url.searchParams.get('limit'))
        const page = Number(url.searchParams.get('page'))
        return route.fulfill({ json: {
          items: directory.slice((page - 1) * limit, page * limit), page, limit,
          total: directory.length, total_pages: Math.ceil(directory.length / limit),
        } })
      }
      if (path.startsWith('/api/v1/admin/access-control/bulk/')) {
        const submitted = route.request().postDataJSON()
        const changes = submitted.usernames.map(username => ({ username, changes: { tab_monitoring: [false, true] } }))
        if (path.endsWith('/apply')) {
          assert.equal(submitted.revision, 'fixture-revision')
          saved.push(submitted)
        }
        return route.fulfill({ json: { count: submitted.usernames.length, updated: changes.length, revision: 'fixture-revision', changes } })
      }
      if (path === '/api/v1/admin/security/config' && method === 'POST') {
        assert.equal(route.request().headers()['x-argus-approval'], 'SYNTHETIC-CODE')
        assert.equal(route.request().postDataJSON().verification_password, 'fixture-credential')
        return route.fulfill({ json: { success: true } })
      }
      const fixtures = {
        '/api/v1/admin/settings': { site_theme: 'light' }, '/api/v1/time': clock,
        '/api/v1/admin/me/permissions': identity,
        '/api/v1/admin/security/config': { ad_server: 'ldap.fixture.test', ad_domain: 'fixture.test' },
        '/api/v1/admin/database/config': { host: 'pg.fixture.test', port: 5432, db_name: 'fixture', user: 'fixture' },
      }
      return route.fulfill({ json: fixtures[path] ?? [] })
    })

    const capture = async (scene, theme) => {
      if (!process.env.ARGUS_ACCESS_SCREENSHOTS) return
      await page.screenshot({ animations: 'disabled', fullPage: true,
        path: new URL(`../../../docs/admin-2.0/screenshots/stage-004-${theme}-${scene}.png`, import.meta.url).pathname })
    }
    const waitMatrix = () => page.getByRole('columnheader', { name: /Оператор мониторинга/ }).waitFor()
    const openPermissions = () => page.getByRole('combobox', { name: 'Операция' }).selectOption('permissions')
    const selectFirst = () => page.getByRole('checkbox', { name: 'Выбрать test-user-1', exact: true }).check()
    for (const theme of ['light', 'dark']) {
      await page.goto(origin + '/admin/roles')
      await waitMatrix()
      if (theme === 'dark') await page.getByRole('button', { name: 'Включить тёмную тему' }).click()
      for (const width of [1024, 1366, 1920]) {
        await page.setViewportSize({ width, height: width === 1920 ? 1080 : 768 })
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth === innerWidth))
      }
      await page.setViewportSize({ width: 1366, height: 768 })
      await capture('matrix', theme)
      await page.getByRole('searchbox', { name: 'Поиск разрешений' }).fill('мониторинг')
      await page.getByText('Состояние служб и ресурсы сервера').waitFor()
      assert.equal(await page.getByText('Чтение системных журналов', { exact: true }).count(), 0)
      await page.getByRole('button', { name: 'Шаблоны', exact: true }).click()
      await page.getByText('Диагностика смены', { exact: true }).waitFor()
      await capture('templates', theme)
      await page.goto(origin + '/admin/users')
      await selectFirst()
      await page.getByRole('button', { name: 'Следующая страница' }).click()
      await page.getByRole('checkbox', { name: 'Выбрать test-user-28', exact: true }).check()
      await page.getByRole('heading', { name: 'Выбрано: 2' }).waitFor()
      await openPermissions()
      await page.getByRole('region', { name: 'Массовое управление' }).getByRole('combobox', { name: 'Мониторинг', exact: true }).selectOption('true')
      await page.getByRole('button', { name: 'Предварительный просмотр' }).click()
      await page.getByText('Изменения затронут 2 из 2 учётных записей.').waitFor()
      await capture('bulk', theme)
      await page.getByRole('button', { name: 'Применить подтверждённые изменения' }).click()
      await page.getByText('Обновлено: 2 из 2').waitFor()
      await page.goto(origin + '/admin/settings')
      await page.getByRole('button', { name: 'Сохранить параметры LDAP/AD' }).click()
      const dialog = page.getByRole('dialog', { name: 'Подтверждение изменения LDAP/AD' })
      await dialog.getByText('ldap.fixture.test · fixture.test').waitFor()
      await capture('approval', theme)
      await dialog.getByLabel('Одноразовый код').fill('SYNTHETIC-CODE')
      await dialog.getByLabel('Доменный пароль инициатора ROOT').fill('fixture-credential')
      await dialog.getByRole('button', { name: 'Подтвердить', exact: true }).click()
      await dialog.waitFor({ state: 'hidden' })
    }
    assert.equal(saved.length, 2)
    assert.deepEqual(saved[0].usernames, ['test-user-1', 'test-user-28'])
    await page.goto(origin + '/admin/roles')
    await waitMatrix()
    await page.getByRole('button', { name: 'Создать роль' }).click()
    const form = page.getByRole('form', { name: 'Редактор роли или шаблона' })
    await form.getByLabel('Название').fill('Синтетическая роль')
    await form.getByRole('checkbox', { name: 'Мониторинг' }).check()
    await form.getByRole('button', { name: 'Сохранить' }).click()
    await page.getByRole('columnheader', { name: /Синтетическая роль/ }).waitFor()
    await page.getByRole('button', { name: 'Шаблоны', exact: true }).click()
    await page.getByRole('listitem').filter({ hasText: 'Диагностика смены' })
      .getByRole('button', { name: 'Копировать' }).click()
    await form.getByLabel('Название').fill('Копия диагностики')
    await form.getByRole('button', { name: 'Сохранить' }).click()
    await page.getByText('Копия диагностики', { exact: true }).waitFor()
    identity = { ...root, role: 'admin', is_superadmin: false, permissions: { ...ROLE_PRESETS.admin, tab_security: false } }
    await page.evaluate(() => window.dispatchEvent(new Event('focus')))
    await page.getByText('Доступ отозван администратором').waitFor()
    await page.waitForURL(origin + '/admin')
    await page.goto(origin + '/admin/sync')
    await page.getByText('Параметры селективного импорта', { exact: true }).waitFor()
    assert.equal(await page.getByRole('button', { name: 'Проверить соединение' }).count(), 0)
    assert.equal(requests.some(([, path]) => path === '/api/v1/sync/config'), false)
    assert.deepEqual(pageErrors, [])
    await context.close()
  }, { port: 4178 })
})
