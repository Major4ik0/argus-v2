import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import { browserHarness } from '../sandbox/browserSupport.mjs'

const backend = process.env.ARGUS_LIVE_BACKEND_ORIGIN
const list = '/api/v1/admin/sessions'
const tokenA = 'live-target-a-fixture'
const tokenB = 'live-target-b-fixture'

async function waitForLoginRedirect(page, origin) {
  const login = origin + '/?login=1'
  if (page.url() === login) return
  // Revocation can trigger overlapping redirects. Observe the committed URL.
  await page.waitForEvent('framenavigated', {
    predicate: frame => frame === page.mainFrame() && frame.url() === login,
    timeout: 10000,
  })
}

async function waitForPresence(context, origin, meets) {
  const end = performance.now() + 10_000
  while (performance.now() < end) {
    const response = await context.request.get(origin + list + '?search=live-target')
    assert.equal(response.status(), 200, await response.text())
    const { items } = await response.json()
    const match = items.find(meets)
    if (match) return match
    await delay(50)
  }
  assert.fail('Изменение присутствия не получено')
}

test('избирательный отзыв журнала, личного состава и игровых модулей', {
  timeout: 90000, skip: !backend || !process.env.ARGUS_TEST_MODULES,
}, async () => {
  await browserHarness(async (browser, origin) => {
    const owner = await browser.newContext()
    const first = await browser.newContext()
    const second = await browser.newContext()
    for (const [context, token] of [[owner, 'live-owner-fixture'], [first, tokenA], [second, tokenB]]) {
      await context.addCookies([{ name: 'argus_session', value: token, url: origin, httpOnly: true }])
    }
    const manager = origin + '/api/v1/admin/games'
    assert.equal((await owner.request.get(manager)).status(), 200)
    assert.equal((await first.request.get(manager)).status(), 403)
    assert.equal((await first.request.post(manager + '/cs', { data: { action: 'test' } })).status(), 403)
    const activation = await first.request.post(origin + '/tavern/activate', {
      data: { phrase: process.env.ARGUS_TEST_GAME_PHRASE },
    })
    assert.equal(activation.status(), 204, await activation.text())
    const journal = await first.newPage()
    const staff = await first.newPage()
    const game = await first.newPage()
    const other = await second.newPage()
    const journalVideo = journal.waitForRequest(request => request.url().endsWith('/journal/video_feed'), { timeout: 12000 })
    const staffLogin = staff.waitForResponse(response => response.url().endsWith('/kafedra/api/auth/argus') && response.ok())
    const profile = await (await first.request.get(origin + '/tavern/hub/profile')).json()
    if (!profile.nick) {
      const assign = await first.request.post(origin + '/tavern/hub/profile', {
        data: {action:'choose',revision:0,name:'Live'+Date.now().toString(36)}
      })
      assert.equal(assign.status(), 200, await assign.text())
    }
    const catalog = game.waitForResponse(response => response.url().endsWith('/tavern/hub/catalog') && response.ok())

    await Promise.all([
      journal.goto(origin + '/journal/', { waitUntil: 'domcontentloaded' }),
      staff.goto(origin + '/kafedra/', { waitUntil: 'domcontentloaded' }),
      game.goto(origin + '/tavern/hub/', { waitUntil: 'domcontentloaded' }),
      other.goto(origin + '/journal/', { waitUntil: 'domcontentloaded' }),
    ])
    await Promise.all([journalVideo, staffLogin, catalog])
    const selected = await waitForPresence(owner, origin, row =>
      row.tabs === 3 && row.modules.join(',') === 'games,journal,kafedra')
    const remaining = await waitForPresence(owner, origin, row => row.public_id !== selected.public_id && row.tabs === 1)
    const result = await owner.request.post(origin + list + '/' + selected.public_id + '/end', { data: {} })
    assert.equal(result.status(), 200, await result.text())
    assert.equal((await result.json()).ended, 1)
    await Promise.all([journal, staff, game].map(page => waitForLoginRedirect(page, origin)))
    assert.equal((await first.request.get(origin + '/tavern/hub/catalog')).status(), 404)
    assert.equal((await first.request.get(origin + '/kafedra/api/auth/me')).ok(), false)
    assert.equal((await first.request.get(origin + '/journal/access-status')).ok(), false)
    assert.equal((await second.request.get(origin + '/journal/access-status')).ok(), true)
    assert.equal(other.url(), origin + '/journal/')
    const retry = await first.request.get(origin + '/api/v1/admin/me/permissions', {
      headers: { Authorization: 'Bearer ' + tokenA },
    })
    assert.equal((await retry.json()).authenticated, false)

    await other.close()
    await waitForPresence(owner, origin, row => row.public_id === remaining.public_id && row.state === 'offline')
    const reopened = await second.newPage()
    await reopened.goto(origin + '/journal/', { waitUntil: 'domcontentloaded' })
    await waitForPresence(owner, origin, row => row.public_id === remaining.public_id && row.state === 'online')
    const endAll = await owner.request.post(origin + list + '/' + remaining.public_id + '/end', {
      data: { all_sessions: true },
    })
    assert.equal(endAll.status(), 200)
    await waitForLoginRedirect(reopened, origin)
  }, {
    port: 4182,
    proxy: Object.fromEntries(['/api', '/journal', '/kafedra', '/tavern'].map(path => [path, { target: backend, ws: true }])),
  })
})
