import { performance } from 'node:perf_hooks'
import { arch, cpus, platform, release } from 'node:os'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { browserHarness } from './browserSupport.mjs'

const root = resolve(process.env.SANDBOX_BENCH_ROOT || '.')
const src = name => pathToFileURL(resolve(root, 'src/sandbox', name)).href
const { makeWorld, settle, stepWorld, populationLimit } = await import(src('world.ts'))
const { newBuilding } = await import(src('industry.ts'))
const { snapshot } = await import(src('storage.ts'))
const durations = []
const targets = [100, 500, 1000, 2500, 5000]
const mib = x => Math.round(x / 1048576 * 100) / 100
const p = (values, percentile) => +values[Math.ceil(values.length * percentile) - 1].toFixed(3)
const cpuQuota = (() => { try { return readFileSync('/sys/fs/cgroup/cpu.max', 'utf8').trim() } catch { return undefined } })()

function makeScenario(limit) {
  const world = makeWorld(42, 'island')
  world.terrain.fill(3)
  world.laws = { weather: false, regrowth: false }
  world.animals = []
  for (let count = 0, index = 0; count < limit; index++) {
    const x = 70 + index % 4 * 72, y = 90 + Math.floor(index / 4) * 80
    const at = y * 512 + x
    const size = Math.min(8, limit - count)
    const village = settle(world, at, size)
    if (!village) throw new Error('Unsupported benchmark population')
    village.food = 35; village.wood = 30; village.stone = 14
    for (let k = 1; k <= 2; k++) world.houses.push(newBuilding(at + k, village.id, 'house', 0))
    for (let dy = -9; dy <= 9; dy++) world.terrain[(y + dy) * 512 + x + 11] = 4
    count += size
  }
  return world
}

global.gc?.()
const startMemory = process.memoryUsage()
const start = performance.now()
for (let run = 0; run < 5; run++) {
  const world = makeScenario(populationLimit)
  for (let i = 0; i < 200; i++) stepWorld(world, () => {})
  for (let i = 0; i < 1000; i++) {
    const step = performance.now()
    stepWorld(world, () => {})
    durations.push(performance.now() - step)
  }
}
durations.sort((a, b) => a - b)
const durationMs = Math.round(performance.now() - start)
global.gc?.()
const memory = process.memoryUsage()
const result = {
  system: { platform: platform(), release: release(), arch: arch(), cpu: cpus()[0]?.model, cpuQuota, node: process.version },
  unsupported: targets.filter(n => n > populationLimit),
  model: { population: populationLimit, n: durations.length, durationMs, p50Ms: p(durations, .50),
    p95Ms: p(durations, .95), p99Ms: p(durations, .99), maxMs: p(durations, 1),
    beforeRssMiB: mib(startMemory.rss), afterRssMiB: mib(memory.rss), afterHeapMiB: mib(memory.heapUsed),
    afterBuffersMiB: mib(memory.arrayBuffers) },
}

if (process.env.SANDBOX_BENCH_NO_BROWSER !== '1') {
  await browserHarness(async (browser, origin) => {
    const page = await browser.newPage({ viewport: { width: 1366, height: 900 } })
    await page.addInitScript(() => {
      window.sandboxDraws = 0
      const draw = CanvasRenderingContext2D.prototype.drawImage
      CanvasRenderingContext2D.prototype.drawImage = function (...args) {
        window.sandboxDraws++
        return draw.apply(this, args)
      }
    })
    await page.goto(origin + '/sandbox')
    const data = snapshot(makeScenario(populationLimit))
    await page.locator('input[type=file]').setInputFiles({
      name: 'performance.json', mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ ...data, terrain: Array.from(data.terrain) })),
    })
    await page.locator('canvas').waitFor()
    const sample = () => page.evaluate(() => new Promise(resolve => {
      const deltas = []
      const startCount = window.sandboxDraws
      let previous = 0
      function measure(now) {
        if (previous) deltas.push(now - previous)
        previous = now
        if (deltas.length >= 180) resolve({ deltas, draws: window.sandboxDraws - startCount })
        else requestAnimationFrame(measure)
      }
      requestAnimationFrame(measure)
    }))
    const paused = await sample()
    await page.getByRole('button', { name: '16×', exact: true }).click()
    const active = await sample()
    const cdp = await page.context().newCDPSession(page)
    const heap = await cdp.send('Runtime.getHeapUsage')
    const row = ({ deltas, draws }) => {
      const seconds = deltas.reduce((a, b) => a + b, 0) / 1000
      deltas.sort((a, b) => a - b)
      return { seconds: +seconds.toFixed(3), rafHz: +(deltas.length / seconds).toFixed(2), draws,
        drawHz: +(draws / seconds).toFixed(2), p95Ms: p(deltas, .95), p99Ms: p(deltas, .99) }
    }
    result.browser = {
      chromium: browser.version(), viewport: '1366×900', rendererHeapMiB: mib(heap.usedSize),
      embedderHeapMiB: mib(heap.embedderHeapUsedSize), backingStorageMiB: mib(heap.backingStorageSize),
      paused: row(paused), active16x: row(active),
    }
  }, { root })
}
console.log(JSON.stringify(result, null, 2))
