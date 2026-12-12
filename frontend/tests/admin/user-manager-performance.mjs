import assert from 'node:assert/strict'
import { browserHarness } from '../sandbox/browserSupport.mjs'

const [baseline, api, size] = process.argv.slice(2)
const count = Number(size)
const target = 'bench-' + String(count).padStart(5, '0')
const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]
const result = {}
for (const [mode, root] of [['baseline', baseline], ['page', process.cwd()]]) {
  const opening = []
  const searching = []
  const heap = []
  const input = []
  await browserHarness(async (browser, origin) => {
    for (let run = 0; run < 3; run++) {
      const session = await browser.newContext({ viewport: { width: 1366, height: 768 } })
      await session.addInitScript(() => localStorage.setItem('auth_token', 'bench-session-1'))
      const page = await session.newPage()
      const cdp = await session.newCDPSession(page)
      const started = performance.now()
      page.setDefaultTimeout(15000)
      await page.goto(origin + '/admin/users')
      const row = page.getByRole('row').filter({ hasText: target })
      await page.locator('tbody tr').first().waitFor()
      opening.push(performance.now() - started)
      await cdp.send('HeapProfiler.collectGarbage')
      heap.push((await cdp.send('Runtime.getHeapUsage')).usedSize / 1024 / 1024)

      const search = page.getByPlaceholder('Поиск по логину или ФИО')
      await search.evaluate(node => {
        node.addEventListener('input', () => {
          const start = performance.now()
          requestAnimationFrame(() => requestAnimationFrame(() => { window.benchInput = performance.now() - start }))
        }, { once: true })
      })
      const searchStart = performance.now()
      await search.fill('бЕНЧ%')
      await row.waitFor()
      await page.waitForFunction(() => document.querySelectorAll('tbody tr').length === 1)
      searching.push(performance.now() - searchStart)
      assert.equal(await page.locator('tbody tr').count(), 1)
      await page.waitForFunction(() => Number.isFinite(window.benchInput))
      input.push(await page.evaluate(() => window.benchInput))
      await session.close()
    }
  }, { root, port: 4177, proxy: { '/api': api } })
  result[mode] = Object.fromEntries(Object.entries({ opening, searching, heap, input })
    .map(([key, samples]) => [key, Number(median(samples).toFixed(2))]))
}
console.log(JSON.stringify({ count, browser: result }))
