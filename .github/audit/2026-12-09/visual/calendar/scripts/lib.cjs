// Общие помощники съёмки. Перезапускаемо: node scripts/<name>.cjs
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')

const ROOT = path.resolve(__dirname, '..')
const BASE = 'https://calendar.templates.bx-shef.by'
const DATE = '2026-12-09'
const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  tablet: { width: 768, height: 1024 },
  phone: { width: 390, height: 844 },
  small: { width: 320, height: 640 }
}
const THEMES = ['light', 'dark']
const VIEWS = ['day', 'week', 'month', 'year']
// Фиксированное «сейчас», чтобы линия текущего времени была в кадре: 10:20 по Минску
const NOW = new Date('2026-12-09T10:20:00+03:00')

async function open(browser, { theme, vp, dsf = 2, touch = false, now = NOW }) {
  const ctx = await browser.newContext({
    viewport: VIEWPORTS[vp],
    deviceScaleFactor: dsf,
    colorScheme: theme,
    locale: 'ru-RU',
    timezoneId: 'Europe/Minsk',
    hasTouch: touch,
    isMobile: touch
  })
  await ctx.addInitScript((t) => {
    try { localStorage.setItem('b24-calendar-color-mode', t) } catch {}
  }, theme)
  const page = await ctx.newPage()
  if (now) await page.clock.setFixedTime(now)
  return { ctx, page }
}

async function go(page, view, date = DATE) {
  await page.goto(`${BASE}/${view}/${date}`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(700)
}

async function themeOf(page) {
  return page.evaluate(() => ({
    cls: document.documentElement.className,
    bg: getComputedStyle(document.body).backgroundColor
  }))
}

function shot(name) { return path.join(ROOT, 'shots', name) }
function save(name, data) { fs.writeFileSync(path.join(ROOT, 'data', name), JSON.stringify(data, null, 2)) }

module.exports = { chromium, ROOT, BASE, DATE, VIEWPORTS, THEMES, VIEWS, NOW, open, go, themeOf, shot, save }
