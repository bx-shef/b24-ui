const { chromium } = require('playwright')
;(async () => {
  const browser = await chromium.launch()
  const report = []
  for (const vp of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
    for (const theme of ['light', 'dark']) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1 })
      const page = await ctx.newPage()
      const errors = []
      page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`) })
      page.on('pageerror', e => errors.push('pageerror: ' + e.message))
      await page.goto('http://localhost:4317/')
      await page.waitForSelector('table tbody tr td')
      await page.waitForTimeout(600)
      const isDark = () => page.evaluate(() => document.documentElement.className)
      if (theme === 'dark') {
        await page.getByRole('button', { name: 'Светлая или тёмная тема' }).click()
        await page.waitForTimeout(400)
      }
      const cls = await isDark()
      const overflow = () => page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }))
      const o1 = await overflow()
      const rows = await page.locator('table tbody tr').count()
      const svg = await page.locator('svg').count()
      await page.screenshot({ path: `shots/${vp.name}-${theme}-page.png` })
      await page.getByRole('button', { name: 'Добавить сделку' }).click()
      await page.waitForSelector('#deal-form')
      await page.waitForTimeout(700)
      // validation
      await page.getByRole('button', { name: 'Сохранить' }).click()
      await page.waitForTimeout(400)
      const dialog = page.getByRole('dialog')
      const box = await dialog.boundingBox()
      const errTexts = await page.locator('#deal-form [id$="-error"]').allTextContents()
      const o2 = await overflow()
      await page.screenshot({ path: `shots/${vp.name}-${theme}-form.png` })
      // fill + save
      await page.getByPlaceholder('Поставка оборудования').fill('Тестовая сделка Playwright')
      await page.locator('#deal-form input[inputmode], #deal-form input[role="spinbutton"]').first().fill('1500')
      await page.getByRole('button', { name: 'Сохранить' }).click()
      await page.waitForTimeout(900)
      const closed = await page.locator('#deal-form').count() === 0
      const rows2 = await page.locator('table tbody tr').count()
      report.push({ vp: vp.name, theme, htmlClass: cls, overflowPage: o1, overflowForm: o2, rows, rowsAfterSave: rows2, svg, dialogBox: box, validation: errTexts, closedAfterSave: closed, errors })
      await ctx.close()
    }
  }
  console.log(JSON.stringify(report, null, 1))
  await browser.close()
})()
