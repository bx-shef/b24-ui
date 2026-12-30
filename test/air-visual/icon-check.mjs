import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { measureIcon } from '../../skills/b24-ui-design-review/scripts/scan.mjs'

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
try {
  const page = await browser.newPage({ offline: true })
  const shape = '<path fill="currentColor" d="M2 2h10v10H2z"/>'
  const icon = '<svg width="16" height="16">' + shape + '</svg>'
  const check = async (content, status, selector = 'button') => {
    await page.setContent('<!doctype html><button>' + content + '</button>')
    const markup = await page.content()
    assert.deepEqual(await measureIcon(page.locator(selector), 'plus'), { id: 'plus', status }, content)
    assert.equal(await page.content(), markup)
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0)
  }
  await check(icon, 'visible')
  await check(icon, 'visible', 'svg')
  await check('<style>svg{background:red;border:1px solid}path{fill:none}</style>' + icon, 'empty')
  await check('<style>path{opacity:1!important}</style>' + icon, 'unknown')
  await check('<style>button{margin-top:1400px}</style>' + icon, 'unknown')
  assert.equal(await page.evaluate(() => window.scrollY), 0)
  await check(icon + icon, 'unknown')
  await check('', 'missing')
  await check(icon.replace(shape, ''), 'empty')
  await check(icon.replace(shape, '<defs>' + shape + '</defs>'), 'empty')
  await check('<style>svg{opacity:0}</style>' + icon, 'hidden')
  await check('<style>path{fill:transparent}</style>' + icon, 'empty')
  await check(icon + '<i style="position:fixed;inset:0;background:white;pointer-events:none"></i>', 'empty')
  console.log('OK: offline SVG rendering, occlusion, ambiguity, restoration')
} finally {
  await browser.close()
}
