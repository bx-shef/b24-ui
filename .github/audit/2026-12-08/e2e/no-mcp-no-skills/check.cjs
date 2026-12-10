const { chromium } = require('playwright')
const URL = 'http://localhost:4173/'
const out = []
;(async () => {
  const browser = await chromium.launch()
  for (const vp of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
    for (const theme of ['light', 'dark']) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1, colorScheme: 'light', isMobile: vp.name === 'mobile', hasTouch: vp.name === 'mobile' })
      const page = await ctx.newPage()
      const errors = []
      page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`) })
      page.on('pageerror', e => errors.push(`pageerror: ${e.message}`))
      page.on('requestfailed', r => errors.push(`requestfailed: ${r.url()}`))
      await page.goto(URL, { waitUntil: 'networkidle' })
      await page.waitForSelector('tbody tr td')
      if (theme === 'dark') {
        await page.getByTestId('theme-toggle').click()
        await page.waitForTimeout(300)
      }
      const r = { vp: vp.name, theme }
      r.htmlClass = await page.evaluate(() => document.documentElement.className)
      r.bodyBg = await page.evaluate(() => getComputedStyle(document.querySelector('header')).backgroundColor)
      r.rows = await page.locator('tbody tr').count()
      r.total = await page.locator('section[aria-label="Показатели"] >> nth=0').innerText().then(t => t.replace(/\s+/g, ' ').slice(0, 120))
      r.chartSvg = await page.locator('svg').count()
      const overflow = () => page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, wide: [...document.querySelectorAll('body *')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > window.innerWidth + 1 && !e.closest('[data-slot=root].overflow-auto, .overflow-auto, .overflow-x-auto') }).slice(0, 5).map(e => e.tagName + '.' + String(e.className).slice(0, 60)) }))
      r.overflowPage = await overflow()
      await page.waitForTimeout(700)
      await page.screenshot({ path: `shots/${vp.name}-${theme}-page.png` })
      await page.getByTestId('add-deal').click()
      await page.waitForSelector('[data-testid=deal-form]')
      await page.waitForTimeout(700)
      r.dialog = await page.evaluate(() => { const d = document.querySelector('[role=dialog]'); if (!d) return null; const b = d.getBoundingClientRect(); return { slot: d.getAttribute('data-slot'), vaul: d.hasAttribute('data-vaul-drawer'), x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) } })
      // validation: submit empty
      await page.getByTestId('deal-save').click()
      await page.waitForTimeout(400)
      r.validation = await page.locator('[data-testid=deal-form] [data-slot=error]').allInnerTexts()
      r.overflowForm = await overflow()
      await page.screenshot({ path: `shots/${vp.name}-${theme}-form.png` })
      // fill and save
      await page.locator('[data-testid=deal-form] input').first().fill('Тестовая сделка')
      await page.locator('[data-testid=deal-form] input').nth(1).fill('12345')
      await page.locator('[data-testid=deal-form] textarea').fill('Комментарий')
      await page.getByTestId('deal-save').click()
      await page.waitForTimeout(1200)
      r.afterSave = { dialogOpen: await page.locator('[data-testid=deal-form]').count(), firstRow: await page.locator('tbody tr').first().innerText().then(t => t.replace(/\s+/g, ' ')) }
      r.errors = errors
      out.push(r)
      await ctx.close()
    }
  }
  await browser.close()
  console.log(JSON.stringify(out, null, 1))
})().catch(e => { console.error(e); process.exit(1) })
