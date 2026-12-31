// node test/smoke/play-deals.mjs http://127.0.0.1:3000
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const url = new URL('/play/', process.argv[2] || 'http://127.0.0.1:3000')
assert(['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(15000)
  await page.goto(url.href)
  const name = 'Пример фильтра сделок'
  const link = page.getByRole('link', { name, exact: true })
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 900 })
    await link.waitFor({ state: 'visible' })
    await link.getByText(name, { exact: true }).waitFor({ state: 'visible' })
    const [example] = await Promise.all([
      page.waitForEvent('popup'),
      link.press('Enter')
    ])
    await example.frameLocator('iframe').getByRole('table').getByText('Настройка CRM').waitFor({ timeout: 15000 })
    assert.equal(await example.evaluate(() => window.opener), null)
    assert.equal(page.url(), url.href)
    await example.close()
  }
} finally {
  await browser.close()
}
