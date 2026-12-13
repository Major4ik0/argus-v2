import assert from 'node:assert/strict'
import { test } from 'node:test'
import { browserHarness } from '../sandbox/browserSupport.mjs'
import { ROLE_PRESETS } from '../../src/components/admin/userRolePresets.ts'

const clock = { utc: '2026-12-11T13:00:00Z', timezone: 'Europe/Moscow', version: '2.2.6.7' }
const root = {
  authenticated: true, username: 'admin-fixture', full_name: 'Тестовый администратор',
  role: 'root', is_admin: true, is_superadmin: true, permissions: ROLE_PRESETS.root,
}
const names = ['Анна Соколова', 'Борис Жуков', 'Вера Литвинова', 'Глеб Гордеев', 'Дарья Власова', 'Елена Орлова',
  'Жанна Петрова', 'Иван Берёзин', 'Кирилл Волков', 'Лидия Кузнецова', 'Мария Котова', 'Николай Лебедев']
const usersApi = '/api/v1/admin/users'

function fixtureUsers() {
  return Array.from({ length: 60 }, (_, i) => {
    const role = ['user', 'laborant', 'admin'][i % 3]
    return {
      id: i + 1, username: `fixture-${String(i + 1).padStart(3, '0')}`,
      full_name: i === 0 ? 'Ёлкин 100%_тест' : names[i % names.length] + (i >= names.length ? ` (${i + 1})` : ''),
      role, is_active: i % 7 !== 0, permissions: { ...ROLE_PRESETS[role] }, is_superadmin: false,
      created_at: clock.utc, updated_at: clock.utc, last_login_at: i % 4 ? clock.utc : null,
      added_by: i % 2 ? 'LDAP' : 'fixture-owner', tavern_access: i % 6 === 0,
    }
  })
}

test('User Manager directory, drawers, paging, filters, permissions and permission revocation', { timeout: 120000 }, async () => {
  await browserHarness(async (browser, origin) => {
    const context = await browser.newContext()
    context.setDefaultTimeout(7500)
    const page = await context.newPage()
    const rows = fixtureUsers()
    let identity = root
    let requests = 0
    let detailReads = 0
    let historyReads = 0
    let forcedDelay = false
    const faults = []
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('requestfailed', request => faults.push(request.url()))
    await context.route('**/api/**', async route => {
      const url = new URL(route.request().url())
      const params = url.searchParams
      const path = url.pathname
      if (path === usersApi) {
        assert.fail('User Manager must not request the entire directory')
      }
      if (path === usersApi + '/page') {
        requests++
        if (!identity.permissions.tab_security) return route.fulfill({ status: 403, json: { detail: 'Доступ отозван' } })
        const query = params.get('q')?.toLowerCase() || ''
        if (forcedDelay && query === 'медленно') {
          await new Promise(resolve => setTimeout(resolve, 1200))
        }
        const filtered = rows.filter(user =>
          (!params.has('role') || params.get('role') === user.role) &&
          (!params.has('active') || (params.get('active') === 'true') === user.is_active) &&
          (!params.has('source') || (params.get('source') === 'ldap') === (user.added_by === 'LDAP')) &&
          (user.username.includes(query) || user.full_name.toLowerCase().includes(query)),
        )
        const sign = params.get('direction') === 'asc' ? 1 : -1
        const sort = params.get('sort')
        filtered.sort((a, b) => sign * (
          (sort === 'name' ? a.full_name.localeCompare(b.full_name, 'ru') : sort === 'login' ? a.username.localeCompare(b.username) : 0)
          || a.id - b.id
        ))
        const limit = Number(params.get('limit'))
        const total_pages = Math.max(1, Math.ceil(filtered.length / limit))
        const page = Math.min(Number(params.get('page')), total_pages)
        const items = filtered.slice((page - 1) * limit, page * limit)
        return route.fulfill({ json: { items, total: filtered.length, page, total_pages, limit } }).catch(() => {})
      }
      if (path === usersApi + '/detail') {
        detailReads++
        return route.fulfill({ json: rows.find(row => row.username === params.get('username')) })
      }
      if (path === usersApi + '/add') {
        const input = route.request().postDataJSON()
        assert.equal(input.create_only, true)
        const user = { ...fixtureUsers()[0], id: 61, ...input, updated_at: clock.utc }
        rows.push(user)
        return route.fulfill({ json: { user } })
      }
      if (path.startsWith(usersApi + '/')) {
        const [username, subsection] = path.slice(usersApi.length + 1).split('/')
        const user = rows.find(row => row.username === username)
        if (route.request().method() === 'DELETE') {
          assert.equal(params.get('expected_updated_at'), user.updated_at)
          rows.splice(rows.indexOf(user), 1)
          return route.fulfill({ json: { success: true } })
        }
        const input = route.request().postDataJSON()
        if (subsection === 'permissions') {
          assert.deepEqual(Object.keys(input), ['permission_patch'])
          Object.assign(user.permissions, input.permission_patch)
        } else {
          assert.equal(input.expected_updated_at, user.updated_at)
          if (input.full_name !== undefined) user.full_name = input.full_name
        }
        user.updated_at = new Date(Date.parse(user.updated_at) + 1000).toISOString()
        return route.fulfill({ json: { user } })
      }
      if (path === '/api/v1/admin/audit') {
        historyReads++
        assert.equal(params.get('entity_type'), 'argus_users')
        assert.equal(params.get('entity_id'), 'fixture-001')
        return route.fulfill({ json: { items: [
          { id: 1, actor_username: root.username, created_at: clock.utc, action_type: 'USER_UPDATE' },
        ], total_pages: 1 } })
      }
      if (path === '/api/v1/admin/game-restrictions') {
        assert.equal(params.get('username'), 'fixture-001')
        return route.fulfill({ json: { rules: [{ id: 1, ends_at: clock.utc }] } })
      }
      const payload = {
        '/api/v1/time': clock, '/api/v1/admin/settings': { site_theme: 'light' },
        '/api/v1/admin/me/permissions': identity,
      }
      return route.fulfill({ json: payload[path] ?? [] })
    })
    await context.addInitScript(() => localStorage.setItem('auth_token', 'browser-test-token'))
    const search = page.getByRole('searchbox', { name: 'Поиск пользователей' })
    const body = page.locator('.admin-user-table tbody')
    const drawer = page.getByRole('dialog')
    const close = () => drawer.getByRole('button', { name: 'Закрыть карточку' }).click()
    const ready = () => page.locator('[aria-busy="false"]').filter({ has: body }).waitFor()
    const setSearch = async value => {
      await search.fill(value)
      await ready()
    }
    const screenshot = async (scene, theme, width, height) => {
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth === innerWidth))
      if (process.env.ARGUS_USER_SCREENSHOTS) await page.screenshot({
        animations: 'disabled', fullPage: true,
        path: new URL(`../../../docs/admin-2.0/screenshots/stage-003-${theme}-${scene}-${width}x${height}.png`, import.meta.url).pathname,
      })
    }
    await page.goto(origin + '/admin/users')
    await ready()
    assert.equal(await body.getByRole('row').count(), 25)
    assert.equal(detailReads, 0)
    await page.getByRole('button', { name: 'Следующая страница' }).click()
    await page.getByText('Страница 2 из 3').waitFor()
    await page.getByRole('combobox', { name: 'На странице' }).selectOption('10')
    await page.getByText('Страница 1 из 6').waitFor()
    assert.equal(await body.getByRole('row').count(), 10)
    await page.getByRole('button', { name: 'Логин', exact: true }).click()
    await page.getByRole('button', { name: 'Открыть fixture-001' }).waitFor()
    assert.equal(await body.getByRole('row').first().getByRole('button').getAttribute('aria-label'), 'Открыть fixture-001')
    await page.getByText('Вид таблицы').click()
    await page.getByLabel('ФИО', { exact: true }).uncheck()
    await page.getByLabel('Компактный режим').check()
    assert.equal(await page.getByRole('columnheader', { name: 'ФИО' }).count(), 0)
    await page.getByLabel('ФИО', { exact: true }).check()
    await page.getByText('Вид таблицы').click()

    forcedDelay = true
    const slow = page.waitForRequest(request => request.url().includes('q=' + encodeURIComponent('медленно')))
    await search.fill('медленно')
    await slow
    await search.fill('ёЛКИН 100%_')
    await body.getByText('Ёлкин 100%_тест', { exact: true }).waitFor()
    assert.ok(faults.some(url => url.includes(encodeURIComponent('медленно'))))
    const afterSearch = requests
    await search.fill('Ё')
    await search.fill('Ёл')
    await search.fill('Ёлк')
    await ready()
    assert.equal(requests, afterSearch + 1)
    assert.equal(await body.getByRole('row').count(), 1)
    await page.getByRole('button', { name: 'Открыть fixture-001' }).click()
    await drawer.getByRole('heading', { name: 'Ёлкин 100%_тест' }).waitFor()
    assert.equal(historyReads, 0)
    await drawer.getByRole('button', { name: 'История' }).click()
    await drawer.getByText('USER_UPDATE · admin-fixture').waitFor()
    assert.equal(historyReads, 1)
    await drawer.getByRole('button', { name: 'Игры', exact: true }).click()
    await drawer.getByText('Доступ к играм ограничен', { exact: false }).waitFor()
    await close()

    for (const theme of ['light', 'dark']) {
      if (theme === 'dark') await page.getByRole('button', { name: 'Включить тёмную тему' }).click()
      for (const width of [1024, 1366, 1920]) {
        const height = width === 1920 ? 1080 : 768
        await page.setViewportSize({ width, height })
        await page.getByRole('button', { name: 'Сбросить фильтры' }).click()
        await ready()
        await screenshot('directory', theme, width, height)
        await setSearch('Ёлкин')
        await screenshot('search', theme, width, height)
        await page.getByRole('button', { name: 'Открыть fixture-001' }).click()
        await drawer.getByRole('heading', { name: 'Ёлкин 100%_тест' }).waitFor()
        await screenshot('profile', theme, width, height)
        await drawer.getByRole('button', { name: 'Разрешения' }).click()
        await drawer.getByRole('checkbox', { name: 'Мониторинг' }).check()
        await screenshot('permissions', theme, width, height)
        await close()
        await page.getByRole('button', { name: 'Сбросить фильтры' }).click()
        await page.getByRole('combobox', { name: 'Фильтр по роли' }).selectOption('laborant')
        await page.getByRole('combobox', { name: 'Фильтр по состоянию' }).selectOption('true')
        await ready()
        assert.ok(await body.getByRole('row').count())
        assert.equal(await body.getByText('Отключена', { exact: true }).count(), 0)
        await screenshot('filters', theme, width, height)
        await page.getByRole('button', { name: 'Добавить пользователя' }).click()
        await drawer.getByLabel('Доменный логин').fill('new-fixture')
        await drawer.getByLabel('ФИО нового пользователя').fill('Синтетический пользователь')
        await screenshot('add', theme, width, height)
        await close()
      }
    }
    await page.getByRole('button', { name: 'Сбросить фильтры' }).click()
    await ready()
    await page.getByRole('button', { name: 'Добавить пользователя' }).click()
    await drawer.getByLabel('Доменный логин').fill('new-fixture')
    await drawer.getByLabel('ФИО нового пользователя').fill('Синтетический пользователь')
    await drawer.getByRole('button', { name: 'Сохранить', exact: true }).click()
    await body.getByText('new-fixture', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Открыть new-fixture' }).click()
    await drawer.getByLabel('ФИО', { exact: true }).fill('Синтетический профиль')
    await drawer.getByRole('button', { name: 'Сохранить изменения' }).click()
    await drawer.getByText('Изменения сохранены').waitFor()
    await drawer.getByRole('button', { name: 'Разрешения' }).click()
    await drawer.getByRole('checkbox', { name: 'Мониторинг' }).check()
    await drawer.getByRole('button', { name: 'Сохранить разрешения' }).click()
    await drawer.getByText('Разрешения обновлены').waitFor()
    await drawer.getByRole('button', { name: 'Профиль' }).click()
    assert.equal(await drawer.getByLabel('ФИО', { exact: true }).inputValue(), 'Синтетический профиль')
    await drawer.getByRole('button', { name: 'Удалить пользователя' }).click()
    await drawer.getByRole('button', { name: 'Подтвердить удаление' }).click()
    await body.getByText('new-fixture', { exact: true }).waitFor({ state: 'hidden' })
    identity = { ...root, role: 'admin', is_superadmin: false,
      permissions: { ...ROLE_PRESETS.admin, tab_security: false } }
    await page.evaluate(() => window.dispatchEvent(new Event('focus')))
    await page.getByText('Доступ отозван администратором').waitFor()
    await page.waitForURL(origin + '/admin')
    assert.deepEqual(errors, [])
    await context.close()
  }, { port: 4176 })
})
