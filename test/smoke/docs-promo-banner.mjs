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
  await page.route('**/api/ai/status', route => route.fulfill({ json: { enabled: true } }))
  await page.addInitScript(() => localStorage.setItem('banner-promo-modal-release', 'true'))
  await page.goto(new URL('/docs/components/button/', site).href)
  const banner = page.locator('[data-banner-id="banner-filter-release"]')
  const link = banner.getByRole('link', { name: 'Попробовать' })
  await link.waitFor()
  const header = page.locator('header').filter({ has: page.locator('[data-slot="toggle"]') }).first()
  await header.getByRole('button', { name: 'Спросить AI' }).waitFor()
  await page.evaluate(() => document.fonts.ready)

  const button = await link.boundingBox()
  const bar = await banner.boundingBox()
  assert.equal(button.height, 24, 'Действие баннера должно сохранять штатный размер xs')
  assert.ok(button.y - bar.y >= 8 && bar.y + bar.height - button.y - button.height >= 8,
    'Кнопка слишком близко к краям баннера')

  const title = banner.locator('[data-slot="title"]')
  const toggle = header.locator('[data-slot="toggle"]')
  const logo = header.getByRole('link', { name: 'bx-shef UI' })
  const version = header.getByText(/^v\d+\.\d+\.\d+/).first()
  for (const width of [320, 375, 390]) {
    await page.setViewportSize({ width, height: 640 })
    assert.match(await title.textContent(), /Фильтр и поиск$/)
    assert.ok(await title.evaluate(el => el.scrollWidth <= el.clientWidth), 'Заголовок обрезан')
    const icon = await banner.locator('[data-slot="icon"]').boundingBox()
    const menu = await toggle.boundingBox()
    const brand = await logo.boundingBox()
    const badge = await version.boundingBox()
    assert.equal(menu.x + menu.width / 2, icon.x + icon.width / 2)
    assert.equal(brand.x, (await title.boundingBox()).x)
    assert.ok(Math.abs(brand.y + brand.height / 2 - badge.y - badge.height / 2) <= 1, 'Версия на другой строке')
  }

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

  const target = await link.boundingBox()
  await page.touchscreen.tap(target.x + target.width / 2, target.y + target.height / 2 - 21)
  const waitForSection = selector => page.waitForFunction((selector) => {
    const top = document.querySelector(selector)?.getBoundingClientRect().top
    return top >= 0 && top < innerHeight
  }, selector)
  const filterUrl = new URL('/#filter', site).href
  await page.waitForURL(filterUrl)
  await waitForSection('#filter')
  assert.equal(await page.locator('#filter a').getAttribute('href'), '/docs/components/filter/#demo')
  const demo = page.locator('#filter')
  await demo.getByText('Сделка 2', { exact: true }).waitFor()
  assert.equal(await page.locator('h1').count(), 1)
  assert.equal(await demo.locator('h1').count(), 0)
  await demo.getByRole('heading', { level: 2, name: 'Фильтр и поиск' }).waitFor()
  await demo.locator('[data-compact] button').tap()
  await page.getByRole('button', { name: 'Найти', exact: true }).waitFor()
  await page.keyboard.press('Escape')

  await page.goto(new URL('/#promo-modal', site).href)
  await waitForSection('#promo-modal')
  await link.click()
  await page.waitForURL(filterUrl)
  await waitForSection('#filter')

  await page.setViewportSize({ width: 1440, height: 980 })
  await page.reload()
  await waitForSection('#filter')
  await demo.getByText('Сделка 2', { exact: true }).waitFor()
  const frame = await demo.locator('.vsk-preview').boundingBox()
  const table = await demo.locator('[data-crm]').boundingBox()
  const heading = await page.locator('#filter h2').boundingBox()
  const docs = await page.locator('#filter a').boundingBox()
  assert.ok(Math.abs(heading.x - frame.x) <= 2)
  assert.ok(Math.abs(docs.x + docs.width - frame.x - frame.width) <= 2)
  const left = table.x - frame.x
  const right = frame.x + frame.width - (table.x + table.width)
  assert.ok(Math.abs(left - right) <= 2, 'Отступы таблицы слева и справа должны совпадать')

  await demo.locator('tbody [data-stage="NEW"]').first().waitFor()
  await demo.locator('a').focus()
  await page.keyboard.press('Tab')
  const source = demo.getByRole('combobox', { name: 'Раздел CRM' })
  assert.ok(await source.evaluate(el => el === document.activeElement && el.matches(':focus-visible')),
    'Tab со ссылки документации должен переводить видимый фокус на выбор раздела CRM')
  await demo.getByPlaceholder('Фильтр и поиск').click()
  await page.getByRole('button', { name: 'Выигранные сделки', exact: true }).click()
  await page.getByRole('button', { name: 'Найти', exact: true }).click()
  const checkWonDeals = async () => {
    await demo.locator('tbody [data-stage="WON"]').first().waitFor()
    await demo.locator('tbody [data-stage]:not([data-stage="WON"])').first().waitFor({ state: 'hidden' })
    assert.ok(await demo.locator('tbody [data-stage="WON"]').count() > 0)
  }
  await checkWonDeals()
  await page.reload()
  await waitForSection('#filter')
  await checkWonDeals()

  await page.goto(new URL('/examples/filter-workspace-example/', site).href)
  await page.locator('[data-crm] tbody [data-stage]').first().waitFor()
  assert.equal(await page.locator('h1').count(), 1)
  assert.equal(await page.getByRole('heading', { level: 1, name: 'Сделки' }).count(), 1)
} finally {
  await browser.close()
}
