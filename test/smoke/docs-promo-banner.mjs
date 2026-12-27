// CHROME_PATH=/usr/bin/chromium node test/smoke/docs-promo-banner.mjs http://127.0.0.1:3000
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const site = process.argv[2]
assert.ok(site, 'Укажите адрес сайта документации')

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
try {
  const page = await browser.newPage({
    viewport: { width: 320, height: 640 },
    colorScheme: 'dark',
    hasTouch: true,
    isMobile: true
  })
  await page.goto(new URL('/docs/components/button/', site).href)
  const banner = page.locator('[data-banner-id="banner-promo-modal-release"]')
  await banner.waitFor()
  await page.evaluate(() => document.fonts.ready)

  const title = banner.locator('[data-slot="title"]')
  assert.ok(await title.evaluate(el => el.scrollWidth <= el.clientWidth), 'Заголовок обрезан')
  const link = banner.getByRole('link', { name: 'Попробовать' })
  const button = await link.boundingBox()
  const bar = await banner.boundingBox()
  assert.equal(button.height, 28, 'Видимая кнопка должна сохранять размер sm')
  assert.ok(button.y - bar.y >= 8 && bar.y + bar.height - button.y - button.height >= 8,
    'Кнопка слишком близко к краям баннера')

  const close = await banner.locator('[data-slot="close"]').boundingBox()
  assert.ok(close.width >= 44 && close.height >= 44, 'Слишком маленькая цель закрытия')
  assert.ok(button.x + button.width <= close.x, 'Кнопки перекрываются')
  assert.ok(await link.evaluate((el) => {
    const { x, y, width, height } = el.getBoundingClientRect()
    const top = y + height / 2 - 22
    return [top, top + 43].every(row => el.contains(document.elementFromPoint(x + width / 2, row)))
  }), 'Область нажатия должна охватывать все 44 px')

  // The transparent part of the touch target must also activate the link.
  const centerY = button.y + button.height / 2
  await page.touchscreen.tap(button.x + button.width / 2, centerY - 21)
  await page.waitForURL(new URL('/#promo-modal', site).href)
} finally {
  await browser.close()
}
