import { chromium, webkit } from 'playwright'
import { preview } from 'vite'

export async function browserHarness(run, { root = process.cwd(), port = Number(process.env.SANDBOX_PORT || 4174) } = {}) {
  const server = await preview({
    root, configFile: false, logLevel: 'silent', preview: { host: '127.0.0.1', port, strictPort: true },
  })
  let browser
  try {
    const engine = process.env.SANDBOX_BROWSER === 'webkit' ? webkit : chromium
    browser = await engine.launch(engine === chromium ? {
      executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox'],
    } : {})
    await run(browser, `http://127.0.0.1:${port}`)
  } finally {
    await browser?.close()
    await server.close()
  }
}

export const worldsInDB = page => page.evaluate(() => new Promise((resolve, reject) => {
  const open = indexedDB.open('argus-living-islands', 3)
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
