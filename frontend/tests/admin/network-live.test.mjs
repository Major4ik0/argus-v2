import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import { browserHarness } from '../sandbox/browserSupport.mjs'

const backend = process.env.ARGUS_LIVE_BACKEND_ORIGIN
const tokenA = 'live-target-a-fixture'
const tokenB = 'live-target-b-fixture'
const rootToken = 'live-owner-fixture'
const networkEndpoint = '/api/v1/admin/network'

function configureNetworkProxy(proxy) {
  function source(outgoing, request) {
    const cookies = request.headers.cookie || ''
    const address = cookies.includes(tokenA) ? '192.0.2.10'
      : cookies.includes(tokenB) ? '203.0.113.20' : '198.51.100.10'
    outgoing.setHeader('X-Forwarded-For', address)
  }
  proxy.on('proxyReq', source)
  proxy.on('proxyReqWs', source)
}

test('сетевой отзыв в реальных модулях и возврат прав без повторного входа', {
  timeout: 90000, skip: !backend || !process.env.ARGUS_TEST_NETWORK,
}, async () => {
  await browserHarness(async (browser, origin) => {
    const owner = await browser.newContext()
    const first = await browser.newContext()
    const second = await browser.newContext()
    for (const [context, token] of [[owner, rootToken], [first, tokenA], [second, tokenB]]) {
      await context.addCookies([{ name: 'argus_session', value: token, url: origin, httpOnly: true }])
    }
    const activation = await first.request.post(origin + '/tavern/activate', { data: { phrase: process.env.ARGUS_TEST_GAME_PHRASE } })
    assert.equal(activation.status(), 204, await activation.text())

    const journal = await first.newPage()
    const kafedra = await first.newPage()
    const games = await first.newPage()
    const peer = await second.newPage()
    const video = journal.waitForRequest(request => request.url().endsWith('/journal/video_feed'))
    const staff = kafedra.waitForResponse(response => response.url().endsWith('/kafedra/api/auth/argus') && response.ok())
    const profile = await (await first.request.get(origin + '/tavern/hub/profile')).json()
    if (!profile.nick) {
      const assign = await first.request.post(origin + '/tavern/hub/profile', {
        data: {action:'choose',revision:0,name:'Live'+Date.now().toString(36)}
      })
      assert.equal(assign.status(), 200, await assign.text())
    }
    const catalog = games.waitForResponse(response => response.url().endsWith('/tavern/hub/catalog') && response.ok())
    await Promise.all([
      journal.goto(origin + '/journal/', { waitUntil: 'domcontentloaded' }),
      kafedra.goto(origin + '/kafedra/', { waitUntil: 'domcontentloaded' }),
      games.goto(origin + '/tavern/hub/', { waitUntil: 'domcontentloaded' }),
      peer.goto(origin + '/journal/', { waitUntil: 'domcontentloaded' }),
    ])
    await Promise.all([video, staff, catalog])
    const deadline = performance.now() + 10000
    for (;;) {
      const sessionPage = await owner.request.get(origin + '/api/v1/admin/sessions?module=journal')
      assert.equal(sessionPage.status(), 200, await sessionPage.text())
      const { items } = await sessionPage.json()
      if (items.some(row => row.tabs === 3 && row.modules.join(',') === 'games,journal,kafedra') && items.length === 2) break
      if (performance.now() > deadline) assert.fail('Вкладки не подтвердили присутствие')
      await delay(50)
    }

    async function apply(data, identifier) {
      const query = identifier ? '?identifier=' + identifier : ''
      const preview = await owner.request.post(origin + networkEndpoint + '/rules/preview' + query, { data })
      assert.equal(preview.status(), 200, await preview.text())
      const { revision, affected } = await preview.json()
      const start = performance.now()
      const updated = await owner.request.post(origin + networkEndpoint + '/rules/apply' + query, { data: { ...data, revision } })
      assert.equal(updated.status(), 200, await updated.text())
      return { ...(await updated.json()), start, affected }
    }

    const timings = []
    const ids = {}
    for (const [scope, tab] of [['journal', journal], ['kafedra', kafedra], ['games', games]]) {
      const body = { target: '192.0.2.10', scope, reason: 'Браузерный сценарий' }
      const result = await apply(body)
      ids[scope] = result.id
      assert.equal(result.revoked, 0)
      assert.equal(result.affected, 1)
      await tab.waitForURL(url => url.pathname === '/')
      timings.push(Math.round((performance.now() - result.start) * 10) / 10)
      assert.equal((await second.request.get(origin + '/journal/access-status')).status(), 200)
      assert.equal((await first.request.get(origin + '/display')).status(), 200)
    }
    assert.equal((await first.request.get(origin + '/journal/video_feed')).status(), 403)
    assert.equal((await first.request.get(origin + '/kafedra/api/auth/me')).status(), 403)
    assert.equal((await first.request.get(origin + '/tavern/hub/catalog')).status(), 403)
    const permissions = (await (await first.request.get(origin + '/api/v1/admin/me/permissions')).json())
    assert.equal(permissions.authenticated, true)
    assert.deepEqual(permissions.network_blocks, ['games', 'journal', 'kafedra'])
    await apply({ target: '192.0.2.10', scope: 'journal', reason: 'Снятие ограничения', enabled: false }, ids.journal)
    assert.equal((await first.request.get(origin + '/journal/access-status')).status(), 200)
    assert.equal((await (await first.request.get(origin + '/api/v1/admin/me/permissions')).json()).permissions.can_view_journal, true)
    assert.equal(peer.url(), origin + '/journal/')
    console.log('ARGUS_NETWORK_LIVE_MS', JSON.stringify(timings))
  }, {
    port: 4183,
    proxy: Object.fromEntries(['/api', '/journal', '/kafedra', '/tavern', '/display'].map(path => [
      path, { target: backend, ws: true, configure: configureNetworkProxy },
    ])),
  })
})
