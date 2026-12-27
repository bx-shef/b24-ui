// CHROME_PATH=/usr/bin/chromium node test/smoke/docs-header.mjs http://127.0.0.1:3000
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const site = process.argv[2]
assert.ok(site, 'Укажите адрес сайта документации')
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.route('**/api/ai/status', route => route.fulfill({ json: { enabled: true } }))
  await page.goto(site)
  const header = page.locator('header').first()
  const search = header.getByRole('button', { name: /Поиск/ })
  const github = header.getByRole('link', { name: 'bx-shef UI на GitHub' })
  await header.getByRole('button', { name: 'Спросить AI' }).waitFor()
  await page.evaluate(() => document.fonts.ready)
  for (const width of [1440, 1280, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    const button = await search.boundingBox()
    assert.ok(button && button.width === button.height, `Поиск развёрнут на ${width}px`)
    if (width >= 640) {
      assert.equal(await github.getAttribute('href'), 'https://github.com/bx-shef/b24-ui')
      assert.equal(await github.getAttribute('target'), '_blank')
      const link = await github.boundingBox()
      assert.ok(link && link.width === button.width && link.height === button.height)
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  // При сенсорном вводе min-size скрывает разницу между обычной и маленькой кнопкой.
  const appearance = async action => action.evaluate((el) => {
    const icon = el.querySelector('[data-slot="leadingIcon"]')
    return [el.offsetWidth, el.offsetHeight, icon.getBoundingClientRect().width, getComputedStyle(icon).color, getComputedStyle(el).backgroundColor]
  })
  assert.deepEqual(await appearance(github), await appearance(search))
  const input = page.locator('[role="dialog"] input:visible').first()
  await search.click()
  await input.waitFor()
  await page.keyboard.press('Escape')
  await input.waitFor({ state: 'hidden' })
  await page.keyboard.press('ControlOrMeta+k')
  await input.waitFor()
} finally {
  await browser.close()
}
