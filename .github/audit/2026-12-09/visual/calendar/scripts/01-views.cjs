// Все виды × темы × экраны. Имена: shots/<view>-<vp>-<theme>.png
const L = require('./lib.cjs')

;(async () => {
  const browser = await L.chromium.launch()
  const log = []
  for (const theme of L.THEMES) {
    for (const vp of Object.keys(L.VIEWPORTS)) {
      const touch = vp === 'phone' || vp === 'small'
      const { ctx, page } = await L.open(browser, { theme, vp, touch })
      const errors = []
      page.on('console', m => m.type() === 'error' && errors.push(m.text().slice(0, 200)))
      page.on('pageerror', e => errors.push('PAGEERROR ' + String(e).slice(0, 200)))
      for (const view of L.VIEWS) {
        await L.go(page, view)
        const t = await L.themeOf(page)
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        await page.screenshot({ path: L.shot(`${view}-${vp}-${theme}.png`) })
        log.push({ view, vp, theme, htmlClass: t.cls, bodyBg: t.bg, overflowX: overflow, errors: errors.splice(0) })
        console.log(view, vp, theme, t.cls, t.bg, overflow)
      }
      await ctx.close()
    }
  }
  L.save('views-log.json', log)
  await browser.close()
})()
