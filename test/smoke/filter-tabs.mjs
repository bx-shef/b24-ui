// node test/smoke/filter-tabs.mjs http://127.0.0.1:4581
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const url = new URL('/filter-source', process.argv[2] || 'http://127.0.0.1:4581')
assert(['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
const context = await browser.newContext({ viewport: { width: 1440, height: 960 } })
const button = (page, name) => page.getByRole('button', { name, exact: true })
const search = page => page.getByPlaceholder('Фильтр и поиск')
async function edit() {
  const page = await context.newPage()
  page.setDefaultTimeout(15000)
  await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 45000 })
  await page.locator('tbody [data-stage]').first().waitFor()
  await search(page).click()
  await button(page, 'Настроить фильтр').click()
  return page
}
try {
  const first = await edit()
  const stale = await edit()
  await button(first, 'Закрепить Сделки в работе').click()
  await button(first, 'Открепить Сделки в работе').waitFor()
  await button(stale, 'Закрепить Сделки в работе').click()
  await stale.getByText(/Список изменён в другой вкладке/).first().waitFor()
  const fresh = await edit()
  assert.equal(await fresh.locator('button[aria-label^="Открепить "]').count(), 1)
  await button(fresh, 'Открепить Сделки в работе').waitFor()
  await first.close()
  await stale.close()
  await fresh.keyboard.press('Escape')
  const cdp = await context.newCDPSession(fresh)
  await cdp.send('Performance.enable')
  for (let cycle = 1; cycle <= 20; cycle++) {
    await search(fresh).click()
    await button(fresh, 'Найти').waitFor()
    await fresh.keyboard.press('Escape')
    await button(fresh, 'Найти').waitFor({ state: 'hidden' })
    if (cycle % 5 === 0) {
      await fresh.evaluate(() => Promise.all(document.getAnimations().filter(animation =>
        animation.effect?.getTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => {}))))
      await cdp.send('HeapProfiler.collectGarbage')
      const { metrics } = await cdp.send('Performance.getMetrics')
      console.log(cycle, metrics.filter(m => ['JSHeapUsedSize', 'JSEventListeners', 'Nodes'].includes(m.name)))
    }
  }
} finally {
  await browser.close()
}
