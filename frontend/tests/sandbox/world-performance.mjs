import { performance } from 'node:perf_hooks'
import { cpus, platform, release } from 'node:os'
import { makeWorld, settle, stepWorld } from '../../src/sandbox/world.ts'
import { canBuild, mapSizes, settingsDefault } from '../../src/sandbox/landscape.ts'
import { portableWorld, readWorld, snapshot } from '../../src/sandbox/storage.ts'
import { integrity } from '../../src/sandbox/worldStore.ts'
import { browserHarness, windowsProfile } from './browserSupport.mjs'

const p = (values, rate) => [...values].sort((a, b) => a - b)[Math.ceil(values.length * rate) - 1]
const round = value => Math.round(value * 100) / 100
const ms = start => round(performance.now() - start)
const mib = value => round(value / 2 ** 20)
const rows = []
for (const size of mapSizes) {
  for (const population of [100, 500, 1000, 2500, 5000]) {
    global.gc?.()
    const before = process.memoryUsage()
    const start = performance.now()
    const world = makeWorld(42, 'mainland', { ...settingsDefault, size })
    const generationMs = ms(start)
    const sites = []
    const stride = Math.max(12, Math.round(size / 18))
    for (let y = stride; y < size - stride && sites.length < 24; y += stride) {
      for (let x = stride; x < size - stride && sites.length < 24; x += stride) {
        const at = y * size + x
        if (canBuild(world, at)) sites.push(at)
      }
    }
    if (!sites.length) throw new Error(`No settlement site at ${size}`)
    let remaining = population
    for (let index = 0; remaining; index++) {
      const amount = Math.min(remaining, 32)
      if (!settle(world, sites[index % sites.length], amount)) throw new Error('Settlement allocation failed.')
      remaining -= amount
    }
    for (let i = 0; i < 32; i++) stepWorld(world, () => {})
    const times = []
    for (let i = 0; i < 96; i++) {
      const beginning = performance.now()
      stepWorld(world, () => {})
      times.push(performance.now() - beginning)
    }
    const saveStart = performance.now()
    const saved = snapshot(world)
    integrity(saved)
    const saveMs = ms(saveStart)
    const encodeStart = performance.now()
    const json = JSON.stringify(portableWorld(saved))
    const exportMs = ms(encodeStart)
    const loadStart = performance.now()
    const restored = readWorld(JSON.parse(json))
    const importMs = ms(loadStart)
    const memory = process.memoryUsage()
    rows.push({ size, population, actualPopulation: restored.people.length, generationMs,
      stepP50: round(p(times, .5)), stepP95: round(p(times, .95)), stepP99: round(p(times, .99)), peak: round(Math.max(...times)),
      rssMiB: mib(memory.rss), arrayBuffersMiB: mib(memory.arrayBuffers), addedBufferMiB: mib(memory.arrayBuffers - before.arrayBuffers),
      layerBytes: world.terrain.length * 9, bytes: Buffer.byteLength(json), saveMs, exportMs, importMs })
  }
}
const browserRows = []
if (!process.env.SANDBOX_BENCH_NO_BROWSER) {
  await browserHarness(async (browser, origin) => {
    for (const size of mapSizes) {
      const world = makeWorld(42, 'mainland', { ...settingsDefault, size })
      const at = world.terrain.findIndex((_tile, index) => canBuild(world, index))
      settle(world, at, 5000)
      const context = await browser.newContext({ viewport: { width: 1366, height: 768 } })
      await windowsProfile(context)
      const page = await context.newPage()
      await page.addInitScript(() => {
        window.worldBench = { draws: 0, duration: [] }
        const original = CanvasRenderingContext2D.prototype.drawImage
        CanvasRenderingContext2D.prototype.drawImage = function (...args) {
          window.worldBench.draws++
          return original.apply(this, args)
        }
        const Native = Worker
        window.Worker = class extends Native {
          constructor(...args) {
            super(...args)
            this.addEventListener('message', ({ data }) => {
              if (data.type === 'saved') window.worldBench.duration.push(data.duration)
            })
          }
        }
      })
      await page.goto(origin + '/sandbox')
      await page.waitForFunction(() => document.querySelector('.li-settings button:enabled'))
      const start = performance.now()
      await page.locator('input[type=file]').setInputFiles({ name: 'stress.json', mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(portableWorld(world))) })
      await page.locator('canvas').waitFor()
      await page.locator('[data-runtime=worker]').waitFor()
      await page.waitForFunction(() => window.worldBench.draws > 0)
      const importToDrawMs = ms(start)
      await page.getByRole('button', { name: '4×', exact: true }).click()
      const render = await page.evaluate(() => new Promise(resolve => {
        const start = performance.now(), before = window.worldBench.draws
        let previous = start
        const elapsed = []
        function frame(time) {
          elapsed.push(Math.max(0, time - previous))
          previous = time
          if (elapsed.length >= 120) {
            resolve({ elapsed, draws: window.worldBench.draws - before, milliseconds: time - start,
              saves: window.worldBench.duration })
          } else requestAnimationFrame(frame)
        }
        requestAnimationFrame(frame)
      }))
      browserRows.push({ size, browser: browser.version(), population: 5000, importToDrawMs,
        rAF: round(120000 / render.milliseconds), canvasHz: round(render.draws * 1000 / render.milliseconds),
        frameP95: round(p(render.elapsed, .95)), workerWriteMs: render.saves.length ? round(p(render.saves, .95)) : null })
      await context.close()
    }
  })
}
console.log(JSON.stringify({ environment: { platform: platform(), release: release(), cpu: cpus()[0]?.model, node: process.version },
  rows, browserRows }, null, 2))
