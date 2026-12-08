import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'
import { preview } from 'vite'

const port = Number(process.env.SANDBOX_PORT || 4199)
const driverPort = Number(process.env.WEBDRIVER_PORT || 4446)
const browserPath = process.env.FIREFOX_PATH
if (!browserPath) throw new Error('Set FIREFOX_PATH to the installed Firefox executable.')
const server = await preview({ configFile: false, logLevel: 'silent', preview: { host: '127.0.0.1', port, strictPort: true } })
const driver = spawn(process.env.GECKODRIVER_PATH || 'geckodriver', ['--host', '127.0.0.1', '--port', String(driverPort), '--log', process.env.WEBDRIVER_LOG || 'info'],
  { stdio: 'inherit', detached: process.platform !== 'win32' })
let session
async function request(method, path, body) {
  const response = await fetch(`http://127.0.0.1:${driverPort}${path}`, {
    method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(path === '/session' ? 70000 : 30000),
  })
  const value = (await response.json()).value
  if (!response.ok) throw new Error(value.message)
  return value
}
async function waitFor(probe) {
  for (let i = 0; i < 80; i++) {
    try { if (await probe()) return } catch { /* Wait for readiness. */ }
    await delay(125)
  }
  throw new Error('Firefox smoke condition timed out.')
}
const run = (script, ...args) => request('POST', `/session/${session}/execute/sync`, { script, args })
const go = url => request('POST', `/session/${session}/url`, { url })
try {
  await waitFor(async () => (await request('GET', '/status')).ready)
  const opened = await request('POST', '/session', { capabilities: { alwaysMatch: {
    browserName: 'firefox', 'moz:firefoxOptions': { binary: browserPath, args: ['-headless'],
      prefs: {
        'general.useragent.override': process.env.SANDBOX_WINDOWS_UA ?? 'Mozilla/5.0 (Windows NT 6.1; Win64; x64; rv:115.0) Gecko/20100101 Firefox/115.0',
        'browser.download.useDownloadDir': true,
      } },
  } } })
  session = opened.sessionId
  assert.match(opened.capabilities.browserVersion, /^115\./)
  await go(`http://127.0.0.1:${port}/sandbox`)
  await waitFor(() => run("return Boolean(document.querySelector('[data-action=settings]'))"))
  await run("document.querySelector('[data-action=settings]').click(); document.querySelector('[name=name]').value = 'Firefox ESR'; document.querySelector('[name=seed]').value = '42'; document.querySelector('.li-settings button').click()")
  await waitFor(() => run("return Boolean(document.querySelector('.li-world:not([hidden])'))"))
  await waitFor(() => run("return Boolean(document.querySelector('[data-runtime]'))"))
  const mode = await run("return document.querySelector('[data-runtime]').dataset.runtime")
  assert.equal(await run("return getComputedStyle(document.querySelector('.li-layout')).display"), 'grid')
  assert.ok(await run("return document.querySelector('canvas').getContext('2d').getImageData(10,10,1,1).data[3] > 0"))
  await run("document.querySelector('[data-speed=\"16\"]').click()")
  await waitFor(() => run("return document.querySelector('[data-value=time]').textContent !== 'Год 0 · День 0'"))
  await run("document.querySelector('[data-action=menu]').click()")
  await waitFor(() => run("return Boolean(document.querySelector('.li-front:not([hidden])'))"))
  await go(`http://127.0.0.1:${port}/sandbox`)
  await waitFor(() => run("return document.querySelector('.li-worlds')?.textContent.includes('Firefox ESR')"))
  await run("document.querySelector('[data-action=load]').click()")
  await waitFor(() => run("return document.querySelector('.li-world:not([hidden])') && document.querySelector('[data-value=time]').textContent !== 'Год 0 · День 0'"))
  console.log(JSON.stringify({ firefox: opened.capabilities.browserVersion, platform: opened.capabilities.platformName,
    mode, checks: ['JavaScript', 'CSS', 'Canvas', 'generation', 'running clock', 'IndexedDB reload'] }))
} finally {
  if (session) await request('DELETE', `/session/${session}`).catch(() => {})
  if (driver.pid && driver.exitCode === null) {
    const exited = once(driver, 'exit')
    if (process.platform === 'win32') driver.kill()
    else process.kill(-driver.pid, 'SIGTERM')
    await exited
  }
  await server.close()
}
