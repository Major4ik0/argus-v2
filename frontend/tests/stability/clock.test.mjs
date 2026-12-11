import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright'

const base = process.env.ARGUS_TEST_URL || 'http://127.0.0.1:5182'

for (const [timezone, instant] of [
  ['Europe/Moscow', '2026-12-11T20:59:50Z'],
  ['UTC', '2026-12-11T23:59:50Z'],
]) {
  test('kiosk clock uses ' + timezone + ' across midnight, independent of the client clock', async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
    let allowSample
    const sampleGate = new Promise(resolve => { allowSample = resolve })
    try {
      const page = await browser.newPage({ timezoneId: 'America/Los_Angeles' })
      await page.clock.install({ time: new Date('2024-01-01T00:00:00Z') })
      await page.routeWebSocket('**/api/v1/kiosk/ws', () => {})
      let samples = 0
      await page.route(base + '/api/**', async route => {
        if (new URL(route.request().url()).pathname.endsWith('/time')) {
          await sampleGate
          await route.fulfill({ json: { timezone, utc: instant } }).catch(() => {})
          samples += 1
        } else {
          await route.fulfill({ status: 503, json: {} })
        }
      })
      // Keep React scheduling live until the lazy route mounts.
      await page.goto(base + '/display', { waitUntil: 'domcontentloaded' })
      await page.getByText(/^\d{2}:\d{2}:\d{2}$/).first().waitFor({ timeout: 10_000 })
      await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 2_000))
      allowSample()

      async function waitForText(pattern) {
        for (let attempt = 0; attempt < 30; attempt += 1) {
          if (await page.getByText(pattern).count()) return
          await page.clock.runFor(100)
          await wait(50)
        }
        throw new Error('Text missing: ' + pattern + '\n' + (await page.locator('body').innerText()).slice(0, 400))
      }

      await waitForText(/^23:59:5\d$/)
      assert(samples > 0)
      const beforeSamples = samples
      await page.clock.runFor(15_000)
      await waitForText(/^00:00:\d{2}$/)
      await waitForText(/12 декабря 2026/)
      assert.equal(samples, beforeSamples)
    } finally {
      allowSample()
      await browser.close()
    }
  })
}

test('historical wall times remain literal and absolute instants agree across clients', async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  try {
    for (const timezoneId of ['America/Los_Angeles', 'Asia/Tokyo']) {
      const page = await browser.newPage({ timezoneId })
      await page.route(base + '/__argus_test', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
      await page.goto(base + '/__argus_test')
      const result = await page.evaluate(async () => {
        const { formatArgusTimestamp, argusDateKey } = await import('/src/utils/argusTime.ts')
        const previous = Object.fromEntries
        Object.fromEntries = undefined
        try {
          return {
            literal: formatArgusTimestamp('2021-12-11 21:05:00'),
            calendar: formatArgusTimestamp('2021-12-11'),
            offsetFree: formatArgusTimestamp('2021-12-11T21:05:00'),
            absolute: formatArgusTimestamp('2021-12-11T21:05:00Z'),
            explicitOffset: formatArgusTimestamp('2021-12-12T00:05:00+03:00'),
            day: argusDateKey(new Date('2021-12-11T21:05:00Z')),
            abort: new AbortController().signal.aborted,
          }
        } finally {
          Object.fromEntries = previous
        }
      })
      assert.equal(result.literal, '2021-12-11 21:05:00')
      assert.equal(result.calendar, '2021-12-11')
      assert.equal(result.offsetFree, '2021-12-11T21:05:00')
      assert.match(result.absolute, /^12\.12\.2021.*00:05:00$/)
      assert.equal(result.absolute, result.explicitOffset)
      assert.equal(result.day, '2021-12-12')
      assert.equal(result.abort, false)
      await page.close()
    }
  } finally {
    await browser.close()
  }
})
