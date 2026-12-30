// node test/smoke/filter-visual.mjs http://127.0.0.1:4581 [screenshots-directory]
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright-core'

const url = new URL('/filter-source', process.argv[2] || 'http://127.0.0.1:4581')
assert(['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname), 'Use a local synthetic playground')
const directory = process.argv[3]
if (directory) await mkdir(directory, { recursive: true })
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
const page = await browser.newPage({ viewport: { width: 1920, height: 960 } })
page.setDefaultTimeout(10000)
const errors = []
page.on('pageerror', error => errors.push(error.message))
const crm = page.locator('[data-crm]')
const input = crm.locator('[data-entry] input')
const compact = crm.locator('[data-compact] button')
const bar = crm.locator('[data-full]')
const rows = page.locator('[data-field-key]')
const button = name => page.getByRole('button', { name, exact: true })
const check = (ok, message) => {
  if (!ok) errors.push(message)
}
const shot = async (name) => {
  if (directory) await page.screenshot({ path: join(directory, name + '.png') })
}
async function settle() {
  await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    await Promise.all(document.getAnimations().filter(a => a.effect?.getComputedTiming().endTime < 1000).map(a => a.finished.catch(() => {})))
  })
}
async function audit(theme, width) {
  const id = theme + '-' + width
  await page.setViewportSize({ width, height: 960 })
  await settle()
  check(await page.locator('html.' + theme).count(), id + ' theme')
  const source = await crm.locator('[aria-label="Раздел CRM"]:visible').first().boundingBox()
  const narrow = await compact.isVisible()
  const trigger = narrow ? compact : input
  const before = await (narrow ? compact : bar).boundingBox()
  check(Math.abs(source.y + source.height / 2 - before.y - before.height / 2) <= 6, id + ' toolbar alignment')
  check(before.x >= 0 && before.x + before.width <= width + 1, id + ' trigger clipped')
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id + ' horizontal overflow')
  check(narrow === ((await crm.locator('.filter-trigger').boundingBox()).width <= 350), id + ' compact threshold')
  await shot(id + '-closed')
  await trigger.press(narrow ? 'Enter' : 'ArrowDown')
  await button('Найти').waitFor()
  await settle()
  const open = await bar.boundingBox()
  if (width >= 1280) check(open.width > before.width, id + ' no expansion')
  await shot(id + '-open')
  const panel = page.getByRole('dialog').filter({ has: button('Найти') }).last()
  const bounds = await panel.boundingBox()
  check(bounds.x >= -1 && bounds.x + bounds.width <= width + 1 && bounds.y >= -1 && bounds.y + bounds.height <= 961, id + ' dialog clipped ' + JSON.stringify(bounds))
  check(await panel.locator('[data-slot="preset-actions"]').isVisible(), id + ' missing presets')
  check(await button('Сбросить').isVisible(), id + ' missing reset')
  const clipped = await panel.evaluate(root => Array.from(root.querySelectorAll('button,input,[role=combobox]')).filter((el) => {
    const rect = el.getBoundingClientRect()
    return rect.width && (rect.left < -1 || rect.right > innerWidth + 1)
  }).map(el => el.ariaLabel || el.placeholder || el.textContent.trim()))
  check(!clipped.length, id + ' controls clipped ' + clipped.join(', '))
  check(!/\b(?:null|undefined)\b/.test(await panel.textContent()), id + ' technical label')
  check(!(await panel.locator('input[placeholder]').evaluateAll(items => items.some(el => /^[a-z]/i.test(el.placeholder)))), id + ' English placeholder')
  await page.keyboard.press('Tab')
  check(await page.evaluate(() => document.activeElement !== document.body), id + ' lost Tab focus')
  await page.keyboard.press('Escape')
  await button('Найти').waitFor({ state: 'hidden' })
  await settle()
  check(await trigger.evaluate(el => el === document.activeElement), id + ' focus not restored')
  console.log(id, narrow ? 'compact' : 'full', before.width, open.width)
}
async function reorder() {
  await input.click()
  await rows.nth(1).waitFor()
  await settle()
  const row = rows.first()
  const handle = row.locator('button[aria-label^="Переместить "]')
  await row.hover()
  await settle()
  check(await handle.evaluate(el => getComputedStyle(el).opacity === '1'), 'hover controls')
  const start = await handle.boundingBox()
  await page.mouse.move(start.x + 4, start.y + 6)
  await page.mouse.down()
  await page.mouse.move(start.x + 4, start.y + 42, { steps: 8 })
  await settle()
  const preview = page.locator('[data-moving]')
  check(await preview.isVisible() && (await handle.boundingBox()).y > start.y + 20, 'drag preview')
  await shot('drag-preview')
  await page.mouse.up()
  await settle()
  const key = await row.getAttribute('data-field-key')
  await handle.press('ArrowDown')
  await settle()
  check(await rows.nth(1).getAttribute('data-field-key') === key, 'keyboard reorder')
}
try {
  await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await crm.locator('tbody tr').nth(1).waitFor({ timeout: 30000 })
  for (const theme of ['light', 'dark', 'edge-light', 'edge-dark']) {
    await page.setViewportSize({ width: 1920, height: 960 })
    await page.getByText(theme, { exact: true }).first().click()
    await page.locator('html.' + theme).waitFor({ state: 'attached' })
    for (const width of [320, 375, 390, 480, 768, 1024, 1280, 1440, 1920]) await audit(theme, width)
  }
  await reorder()
  assert.deepEqual(errors, [])
} catch (error) {
  console.error(error.message, errors)
  await shot('failure')
  throw error
} finally {
  await browser.close()
}
