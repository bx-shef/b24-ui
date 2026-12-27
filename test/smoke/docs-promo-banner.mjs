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
  const link = banner.getByRole('link', { name: 'Попробовать' })
  await link.waitFor()
  await page.evaluate(() => document.fonts.ready)

  const button = await link.boundingBox()
  const bar = await banner.boundingBox()
  assert.ok(button.y - bar.y >= 8 && bar.y + bar.height - button.y - button.height >= 8,
    'Кнопка слишком близко к краям баннера')

  await link.tap()
  await page.waitForURL(new URL('/#promo-modal', site).href)
} finally {
  await browser.close()
}
