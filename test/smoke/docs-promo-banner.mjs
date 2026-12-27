// CHROME_PATH=/usr/bin/chromium node test/smoke/docs-promo-banner.mjs http://127.0.0.1:3000
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const site = process.argv[2]
assert.ok(site, 'Укажите адрес сайта документации')

function luminance(color) {
  const rgb = color.match(/^rgb\((\d+), (\d+), (\d+)\)$/)
  assert.ok(rgb, `Ожидается непрозрачный цвет кнопки, получен ${color}`)
  const [r, g, b] = rgb.slice(1).map(channel => Number(channel) / 255)
    .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
try {
  const page = await browser.newPage({
    viewport: { width: 320, height: 640 },
    colorScheme: 'light',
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
  assert.equal(button.height, 24, 'Действие баннера должно сохранять штатный размер xs')
  assert.ok(button.y - bar.y >= 8 && bar.y + bar.height - button.y - button.height >= 8,
    'Кнопка слишком близко к краям баннера')

  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme })
    await page.waitForFunction(dark => document.documentElement.classList.contains('dark') === dark, colorScheme === 'dark')
    const colors = await link.evaluate((el) => {
      const style = getComputedStyle(el)
      return [style.color, style.backgroundColor]
    })
    const [lower, higher] = colors.map(luminance).sort((a, b) => a - b)
    const contrast = (higher + 0.05) / (lower + 0.05)
    assert.ok(contrast >= 4.5, `${colorScheme}: контраст подписи ${contrast.toFixed(2)}:1`)
  }

  await link.tap()
  await page.waitForURL(new URL('/#promo-modal', site).href)
} finally {
  await browser.close()
}
