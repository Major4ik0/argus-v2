import { performance, PerformanceObserver } from 'node:perf_hooks'
import { arch, cpus, platform, release } from 'node:os'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { browserHarness, windowsProfile } from './browserSupport.mjs'

const root = resolve(process.env.SANDBOX_BENCH_ROOT || '.')
const src = name => pathToFileURL(resolve(root, 'src/sandbox', name)).href
const { makeWorld, reach, settle, stepWorld, populationLimit } = await import(src('world.ts'))
const { newBuilding } = await import(src('industry.ts'))
const { readWorld, snapshot, portableWorld } = await import(src('storage.ts'))
const mib = x => Math.round(x / 1048576 * 100) / 100
const p = (values, percentile) => values.length ? +values[Math.ceil(values.length * percentile) - 1].toFixed(3) : null
const elapsed = start => +(performance.now() - start).toFixed(3)
const cpuQuota = (() => { try { return readFileSync('/sys/fs/cgroup/cpu.max', 'utf8').trim() } catch { return undefined } })()
const long = process.env.SANDBOX_LONG === '1'
const sizes = long ? [5000] : [100, 500, 1000, 2500, 5000]
const [width, height] = (process.env.SANDBOX_VIEWPORT ?? '1366x768').split('x').map(Number)
const targets = process.env.SANDBOX_ONLY ? sizes.filter(n => n === Number(process.env.SANDBOX_ONLY)) : sizes
const rows = targets.map(population => ({ population, supported: population <= populationLimit }))
const ticks = long ? 7_200 : 550

function scenario(population) {
  const world = makeWorld(42, 'island')
  world.terrain.fill(3)
  world.laws = { weather: false, regrowth: false }
  world.animals = []
  const perTown = population <= 100 ? 8 : population <= 1000 ? 32 : 80
  for (let count = 0, index = 0; count < population; index++) {
    const x = 40 + index % 8 * 61, y = 40 + Math.floor(index / 8) * 61
    const at = y * 512 + x
    const size = Math.min(perTown, population - count)
    const village = settle(world, at, size)
    if (!village) throw new Error('Unsupported benchmark population')
    village.food = 55; village.wood = 35; village.stone = 18
    const houses = population <= 100 ? 2 : Math.max(2, Math.ceil(size / 6))
    for (let k = 1; k <= houses; k++) world.houses.push(newBuilding(at + k, village.id, 'house', 0))
    if (population > 100) {
      world.houses.push(newBuilding(at + 512 + 4, village.id, 'farm', 0),
        newBuilding(at + 512 + 5, village.id, 'workshop', 0))
    }
    for (let dy = -9; dy <= 9; dy++) world.terrain[(y + dy) * 512 + x + 17] = 4
    count += size
  }
  if (world.people.length !== population) throw new Error('Unexpected entity count')
  return world
}

const routeWorld = makeWorld(42, 'island')
routeWorld.terrain.fill(3)
const routeTimes = []
let routeFound = 0
for (let index = 0; index < 140; index++) {
  const start = performance.now()
  if (reach(routeWorld, 256 * 512 + 256, 55, at => at === 256 * 512 + 306)) routeFound++
  routeTimes.push(performance.now() - start)
}
routeTimes.sort((a, b) => a - b)
const gc = []
const observer = new PerformanceObserver(list => gc.push(...list.getEntries().map(e => ({ start: e.startTime, end: e.startTime + e.duration }))))
observer.observe({ entryTypes: ['gc'] })

for (const row of rows.filter(r => r.supported)) {
  global.gc?.()
  const before = process.memoryUsage()
  const world = scenario(row.population)
  for (let i = 0; i < 160; i++) stepWorld(world, () => {})
  const recorded = []
  let activeResidents = 0
  let processed = 0
  let tickWall = 0
  const started = performance.now()
  for (let i = 0; i < ticks; i++) {
    const startedStep = performance.now()
    const cpu = process.cpuUsage()
    stepWorld(world, () => {})
    const duration = performance.now() - startedStep
    const used = process.cpuUsage(cpu)
    recorded.push({ start: startedStep, duration, cpu: (used.user + used.system) / 1000 })
    processed += world.people.length
    if (i % 32 === 0) activeResidents += world.people.filter(p => p.work !== null || p.route.length).length
    tickWall += duration
  }
  const total = elapsed(started)
  const data = snapshot(world)
  const after = process.memoryUsage()
  let startedSave = performance.now()
  const json = JSON.stringify(portableWorld ? portableWorld(data) : { ...data, terrain: Array.from(data.terrain) })
  const encodeMs = elapsed(startedSave)
  startedSave = performance.now()
  readWorld(JSON.parse(json))
  const decodeMs = elapsed(startedSave)
  await new Promise(resolve => setImmediate(() => setImmediate(resolve)))
  recorded.sort((a, b) => a.duration - b.duration)
  const samples = recorded.map(s => s.duration)
  const peak = recorded.at(-1)
  row.model = { ticks, durationMs: total, p50Ms: p(samples, .50), p95Ms: p(samples, .95), p99Ms: p(samples, .99),
    peakMs: p(samples, 1), peakCpuMs: +peak.cpu.toFixed(3),
    peakOverlapsGC: gc.some(e => e.end > peak.start && e.start < peak.start + peak.duration),
    entitiesHandledPerSecond: Math.round(processed / (tickWall / 1000)),
    activePerSample: +(activeResidents / Math.ceil(ticks / 32)).toFixed(1), endPopulation: world.people.length,
    beforeRssMiB: mib(before.rss), afterRssMiB: mib(after.rss), afterHeapMiB: mib(after.heapUsed),
    buffersMiB: mib(after.arrayBuffers), saveBytes: Buffer.byteLength(json), encodeMs, decodeMs }
}
observer.disconnect()

if (process.env.SANDBOX_BENCH_NO_BROWSER !== '1' && !long) {
  await browserHarness(async (browser, origin) => {
    for (const row of rows.filter(r => r.supported)) {
      const context = await browser.newContext({ viewport: { width, height } })
      await windowsProfile(context)
      const page = await context.newPage()
      await page.addInitScript(() => {
        window.sandboxPerf = { draws: 0, commits: [], long: [], syncPuts: [], workerWrites: [], phase: 'load' }
        if (window.Worker) {
          const NativeWorker = window.Worker
          window.Worker = class extends NativeWorker {
            constructor(...args) {
              super(...args)
              this.addEventListener('message', ({ data }) => {
                if (data.type === 'saved') window.sandboxPerf.workerWrites.push(data.duration)
              })
            }
          }
        }
        const draw = CanvasRenderingContext2D.prototype.drawImage
        CanvasRenderingContext2D.prototype.drawImage = function (...args) {
          window.sandboxPerf.draws++
          return draw.apply(this, args)
        }
        const put = IDBObjectStore.prototype.put
        const seen = new WeakSet()
        const timed = function (native, args) {
          if ((this.name === 'snapshots' || this.name === 'worlds') && !seen.has(this.transaction)) {
            seen.add(this.transaction)
            const mark = performance.now()
            this.transaction.addEventListener('complete', () => window.sandboxPerf.commits.push(performance.now() - mark))
          }
          const started = performance.now()
          const result = native.apply(this, args)
          if (this.name === 'snapshots') window.sandboxPerf.syncPuts.push(performance.now() - started)
          return result
        }
        IDBObjectStore.prototype.put = function (...args) { return timed.call(this, put, args) }
        const add = IDBObjectStore.prototype.add
        IDBObjectStore.prototype.add = function (...args) { return timed.call(this, add, args) }
        if (PerformanceObserver.supportedEntryTypes.includes('longtask')) {
          new PerformanceObserver(list => window.sandboxPerf.long.push(...list.getEntries().map(e => ({ duration: e.duration, phase: window.sandboxPerf.phase }))))
            .observe({ type: 'longtask', buffered: true })
        }
      })
      await page.goto(origin + '/sandbox')
      await page.waitForFunction(() => document.querySelector('.li-settings button:enabled'))
      const data = snapshot(scenario(row.population))
      const start = performance.now()
      await page.locator('input[type=file]').setInputFiles({
        name: 'performance.json', mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(portableWorld ? portableWorld(data) : { ...data, terrain: Array.from(data.terrain) })),
      })
      await page.locator('canvas').waitFor().catch(async error => {
        throw new Error(`${error.message}; ${await page.locator('.li-front-note').textContent()}`)
      })
      const loadMs = elapsed(start)
      if (await page.locator('[data-graphics-profile]').count()) {
        await page.locator('.li-graphics summary').click()
        await page.locator('[data-graphics-profile]').selectOption(process.env.SANDBOX_PROFILE ?? 'high')
        await page.locator('.li-graphics summary').click()
      }
      await page.evaluate(() => { window.sandboxPerf.phase = 'idle' })
      const sample = () => page.evaluate(() => new Promise(resolve => {
        const deltas = []
        const startCount = window.sandboxPerf.draws
        let previous = 0
        function measure(now) {
          if (previous) deltas.push(now - previous)
          previous = now
          if (deltas.length >= 120) resolve({ deltas, draws: window.sandboxPerf.draws - startCount })
          else requestAnimationFrame(measure)
        }
        requestAnimationFrame(measure)
      }))
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      const paused = await sample()
      await page.getByRole('button', { name: '1×', exact: true }).click()
      await page.evaluate(() => { window.sandboxPerf.phase = '1x' })
      const normal = await sample()
      await page.getByRole('button', { name: '16×', exact: true }).click()
      await page.evaluate(() => { window.sandboxPerf.phase = '16x' })
      const active = await sample()
      const cdp = await page.context().newCDPSession(page)
      const heap = await cdp.send('Runtime.getHeapUsage')
      const tabStats = await page.evaluate(() => window.sandboxPerf)
      const frameStats = ({ deltas, draws }) => {
        const seconds = deltas.reduce((a, b) => a + b, 0) / 1000
        deltas.sort((a, b) => a - b)
        return { seconds: +seconds.toFixed(3), rafHz: +(deltas.length / seconds).toFixed(2), draws,
          drawHz: +(draws / seconds).toFixed(2), p95Ms: p(deltas, .95), p99Ms: p(deltas, .99) }
      }
      row.browser = {
        chromium: browser.version(), viewport: `${width}×${height}`, rendererHeapMiB: mib(heap.usedSize),
        backingStorageMiB: mib(heap.backingStorageSize), loadMs, longTasks: tabStats.long.length,
        longestTaskMs: Math.max(0, ...tabStats.long.map(task => task.duration)),
        longestActiveTaskMs: Math.max(0, ...tabStats.long.filter(task => task.phase === '1x' || task.phase === '16x').map(task => task.duration)),
        commitP95Ms: p(tabStats.commits.sort((a,b) => a-b), .95),
        syncPutP95Ms: p(tabStats.syncPuts.sort((a,b) => a-b), .95),
        workerWriteP95Ms: p(tabStats.workerWrites.sort((a,b) => a-b), .95),
        paused: frameStats(paused), active1x: frameStats(normal), active16x: frameStats(active),
      }
      await page.close()
    }
  }, { root })
}
console.log(JSON.stringify({
  system: { platform: platform(), release: release(), arch: arch(), cpu: cpus()[0]?.model, cpuQuota, node: process.version },
  landRoute50: { found: routeFound, n: routeTimes.length, p95Ms: p(routeTimes, .95), p99Ms: p(routeTimes, .99) },
  rows,
}, null, 2))
