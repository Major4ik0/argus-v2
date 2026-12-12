import * as playwright from 'playwright'
import { pathToFileURL } from 'node:url'
import { preview } from 'vite'

export async function browserHarness(run, { root = process.cwd(), port = Number(process.env.SANDBOX_PORT || 4174), proxy } = {}) {
  const server = await preview({
    root, configFile: false, logLevel: 'silent', preview: { host: '127.0.0.1', port, strictPort: true, proxy },
  })
  let browser
  try {
    const tools = process.env.SANDBOX_PLAYWRIGHT_MODULE ? await import(pathToFileURL(process.env.SANDBOX_PLAYWRIGHT_MODULE).href) : playwright
    const engine = tools[process.env.SANDBOX_BROWSER || 'chromium']
    browser = await engine.launch(engine === tools.chromium ? {
      executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox'], timeout: 15000,
    } : { timeout: 15000 })
    await run(browser, `http://127.0.0.1:${port}`)
  } finally {
    await browser?.close()
    await server.close()
  }
}

export const worldsInDB = page => page.evaluate(() => new Promise((resolve, reject) => {
  const open = indexedDB.open('argus-living-islands', 4)
  open.onerror = () => reject(open.error)
  open.onsuccess = () => {
    const db = open.result
    const read = db.transaction('catalog').objectStore('catalog').getAll()
    read.onsuccess = () => { resolve(read.result); db.close() }
    read.onerror = () => { reject(read.error); db.close() }
  }
}))

export const selectWorld = (page, name) => page.getByRole('article').filter({ has: page.getByText(name, { exact: true }) })

export async function createWorld(page, title, seed) {
  await page.getByRole('button', { name: 'Новый мир', exact: true }).click()
  await page.locator('input[name=name]').fill(title)
  await page.locator('input[name=seed]').fill(String(seed))
  await page.getByRole('button', { name: 'Создать мир', exact: true }).click()
  await page.locator('canvas').waitFor()
}

export function windowsProfile(context, version = process.env.SANDBOX_WINDOWS_VERSION || '10.0', platformVersion = version === '6.1' ? '0.1.0' : '10.0.0') {
  return context.addInitScript(({ version, platformVersion }) => {
    Object.defineProperty(navigator, 'userAgent', { value: `Mozilla/5.0 (Windows NT ${version}; Win64; x64)` })
    Object.defineProperty(navigator, 'userAgentData', { value: {
      platform: 'Windows', getHighEntropyValues: async () => ({ platformVersion }),
    } })
  }, { version, platformVersion })
}
