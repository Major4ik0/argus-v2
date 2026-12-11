import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright'

const base = process.env.ARGUS_TEST_URL || 'http://127.0.0.1:5182'
const baseline = process.env.ARGUS_TEST_BASELINE === '1'

test('admin input, local filters, WebSocket events and slow user creation', async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  try {
    const page = await browser.newPage({ timezoneId: 'America/Los_Angeles' })
    const requests = []
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.addInitScript(() => {
      if (location.pathname === '/admin') {
        localStorage.setItem('current_username', 'reviewer')
        localStorage.setItem('exact_role', 'admin')
      }
    })
    let socket
    await page.routeWebSocket('**/api/v1/kiosk/ws', ws => { socket = ws })
    const rows = Array.from({ length: 5000 }, (_, index) => ({
      id: index, username: 'test' + index, full_name: 'Пользователь ' + index,
      created_at: '2026-01-01T10:00:00Z', added_by: 'LDAP', role: 'user', is_active: true,
      permissions: {},
    }))
    let finishAdd
    const slowAdd = new Promise(resolve => { finishAdd = resolve })
    // Instrument the component body in the development server for both revisions.
    await page.route('**/src/pages/AdminPanel.tsx*', async route => {
      const response = await route.fetch()
      const module = await response.text()
      const anchor = 'const [activeTab, setActiveTab]'
      assert(module.includes(anchor))
      await route.fulfill({ response, body: module.replace(anchor, "performance.mark('argus-admin-render'); " + anchor) })
    })
    await page.route(base + '/api/**', async route => {
      const url = new URL(route.request().url())
      requests.push(url.pathname)
      if (url.pathname.endsWith('/users/add')) {
        const payload = route.request().postDataJSON()
        await slowAdd
        await route.fulfill({ json: { user: { ...rows[0], ...payload, id: 5001, added_by: 'reviewer' } } })
      } else {
        const json = url.pathname.endsWith('/me/permissions')
          ? { authenticated: true, role: 'admin', permissions: { can_view_admin: true, tab_screen: true, tab_security: true } }
          : url.pathname.endsWith('/users') ? rows
          : url.pathname.endsWith('/variants') || url.pathname.endsWith('/batches') ? [] : {}
        await route.fulfill({ json })
      }
    })
    await page.goto(base + '/admin')
    await page.getByRole('button', { name: 'Пользователи и доступ' }).click({ timeout: 8000 }).catch(async error => { throw new Error(await page.locator('body').innerText() + errors.join(', '), { cause: error }) })
    await page.getByText('test4999', { exact: true }).waitFor()
    if (!baseline) {
      assert(!requests.includes('/api/v1/admin/database/config'))
      assert(!requests.some(path => path.includes('/sync/')))
    }
    const input = page.getByPlaceholder(/Доменный логин/)
    const search = page.getByRole('searchbox')
    await input.focus()
    const before = requests.length
    await page.evaluate(() => {
      window.argusInputFrames = []
      performance.clearMarks('argus-admin-render')
      document.querySelector('input[placeholder^="Доменный логин"]').addEventListener('input', () => {
        const start = performance.now()
        requestAnimationFrame(() => window.argusInputFrames.push(performance.now() - start))
      })
    })
    await input.pressSequentially('new.account', { delay: 35 })
    await page.waitForFunction(() => window.argusInputFrames.length === 11)
    const profile = await page.evaluate(() => ({
      inputEvents: window.argusInputFrames.length,
      maxUntilAnimationFrameMs: Math.max(...window.argusInputFrames),
      panelRenders: performance.getEntriesByName('argus-admin-render').length,
    }))
    console.log(JSON.stringify(profile))
    if (!baseline) assert.equal(profile.panelRenders, 0)
    await input.press('Home')
    await input.press('ArrowRight')
    for (let i = 0; i < 10; i += 1) {
      socket.send(JSON.stringify({ type: 'FACE_RECOGNITION', recognized: true, name: String(i) }))
    }
    assert.equal(await input.inputValue(), 'new.account')
    assert.deepEqual(await input.evaluate(el => [el === document.activeElement, el.selectionStart]), [true, 1])
    await search.pressSequentially('test4999')
    await page.getByText('test4999', { exact: true }).waitFor()
    await search.fill('Пользователь 4998')
    await page.getByText('test4998', { exact: true }).waitFor()
    assert.equal(requests.length, before)
    await search.fill('')
    await page.getByLabel('Способ добавления').selectOption('other')
    const form = input.locator('xpath=ancestor::form')
    await form.getByRole('button', { name: 'Сохранить', exact: true }).click()
    await input.press('Enter')
    assert.equal(await input.inputValue(), 'new.account')
    finishAdd()
    await page.getByText('new.account', { exact: true }).waitFor()
    assert.equal(await input.inputValue(), '')
    assert.equal(await page.getByLabel('Способ добавления').inputValue(), 'other')
    assert.equal(requests.filter(path => path.endsWith('/users/add')).length, 1)
    assert.equal(requests.filter(path => path.endsWith('/users')).length, baseline ? 2 : 1)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})

test('login types locally and submits credentials only once', { skip: baseline }, async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(8000)
    await page.routeWebSocket('**/api/v1/kiosk/ws', () => {})
    const requests = []
    let finishLogin
    const slowLogin = new Promise(resolve => { finishLogin = resolve })
    await page.route(base + '/api/**', async route => {
      const path = new URL(route.request().url()).pathname
      requests.push(path)
      if (path.endsWith('/login')) {
        await slowLogin
        await route.fulfill({ status: 401, json: { detail: 'Неверный пароль' } })
      } else {
        await route.fulfill({ status: 503, json: {} })
      }
    })
    await page.goto(base, { waitUntil: 'networkidle' })
    const login = page.getByPlaceholder('Логин', { exact: true })
    await login.waitFor()
    const before = requests.length
    await login.pressSequentially('domain.login')
    assert.equal(requests.length, before)
    assert.equal(await login.inputValue(), 'domain.login')
    const password = page.getByPlaceholder('Пароль', { exact: true })
    await password.fill('test-password')
    const request = page.waitForRequest(req => req.url().endsWith('/api/v1/admin/login'))
    await password.press('Enter')
    await request
    await password.evaluate(el => el.form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })))
    finishLogin()
    await page.getByText('Неверный пароль', { exact: true }).waitFor()
    assert.equal(requests.filter(path => path.endsWith('/login')).length, 1)
    assert.equal(await login.inputValue(), 'domain.login')
    assert.equal(new URL(page.url()).pathname, '/')
  } finally {
    await browser.close()
  }
})

test('permission refresh hides a revoked tab and loads a newly granted tab on selection', { skip: baseline }, async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  try {
    const page = await browser.newPage()
    const requests = []
    let auditAllowed = true
    let securityAllowed = false
    await page.routeWebSocket('**/api/v1/kiosk/ws', () => {})
    await page.route(base + '/api/**', async route => {
      const path = new URL(route.request().url()).pathname
      requests.push(path)
      const json = path.endsWith('/me/permissions')
        ? { authenticated: true, role: 'admin', permissions: {
          tab_screen: true, tab_audit: auditAllowed, tab_security: securityAllowed,
        } }
        : path.endsWith('/users') || path.endsWith('/variants') ? [] : {}
      await route.fulfill({ json })
    })
    await page.goto(base + '/admin')
    const audit = page.getByRole('button', { name: 'Журнал аудита' })
    const security = page.getByRole('button', { name: 'Пользователи и доступ' })
    assert.equal(await security.count(), 0)
    const auditLoad = page.waitForRequest(req => new URL(req.url()).pathname === '/api/v1/admin/audit')
    await audit.click()
    await auditLoad
    auditAllowed = false
    securityAllowed = true
    await page.evaluate(() => window.dispatchEvent(new Event('focus')))
    await audit.waitFor({ state: 'detached' })
    await security.waitFor()
    assert(!requests.includes('/api/v1/admin/users'))
    const usersLoad = page.waitForRequest(req => req.url().endsWith('/api/v1/admin/users'))
    await security.click()
    await usersLoad
    await page.getByPlaceholder(/Доменный логин/).waitFor()
    assert.equal(requests.filter(path => path === '/api/v1/admin/audit').length, 1)
  } finally {
    await browser.close()
  }
})
