// Геометрия формы события и поповеров: выход за край поповера/экрана, перенос подписей, размеры целей нажатия.
// BASE можно переопределить: BASE=http://127.0.0.1:4601 node scripts/06-forms.cjs main  → data/forms-main.json, shots/main-*.png
const L = require('./lib.cjs')
const BASE = process.env.BASE || L.BASE
const tagName = process.argv[2] || 'demo'
const out = {}
const dialogInfo = () => {
  const d = [...document.querySelectorAll('[role=dialog]')].pop(); if (!d) return null
  const b = d.getBoundingClientRect(); const s = getComputedStyle(d)
  const kids = [...d.querySelectorAll('input,textarea,button,[role=spinbutton],[role=group],span.text-sm')].filter(x => x.getBoundingClientRect().width > 0)
  const maxRight = Math.max(...kids.map(x => x.getBoundingClientRect().right))
  const over = kids.filter(x => x.getBoundingClientRect().right > b.right + 0.5).map(x => ({ el: (x.getAttribute('aria-label') || x.textContent.trim() || x.tagName).slice(0, 30), right: Math.round(x.getBoundingClientRect().right) }))
  const labels = [...d.querySelectorAll('span.text-sm.text-muted')].map(x => ({ t: x.textContent.trim(), w: Math.round(x.getBoundingClientRect().width), h: Math.round(x.getBoundingClientRect().height), lineH: getComputedStyle(x).lineHeight, lines: Math.round(x.getBoundingClientRect().height / parseFloat(getComputedStyle(x).lineHeight)), color: getComputedStyle(x).color }))
  const btns = [...d.querySelectorAll('button')].filter(x => x.getBoundingClientRect().width > 0).map(x => ({ t: (x.textContent.trim() || x.getAttribute('aria-label') || '').slice(0, 30), w: Math.round(x.getBoundingClientRect().width), h: Math.round(x.getBoundingClientRect().height), bg: getComputedStyle(x).backgroundColor }))
  return { rect: { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), right: Math.round(b.right), bottom: Math.round(b.bottom) }, viewport: [innerWidth, innerHeight], offRight: Math.max(0, Math.round(b.right - innerWidth)), offBottom: Math.max(0, Math.round(b.bottom - innerHeight)), contentMaxRight: Math.round(maxRight), contentOverflowRight: Math.max(0, Math.round(maxRight - b.right)), overflowing: over.slice(0, 8), labels, btns, bg: s.backgroundColor, backdrop: s.backdropFilter }
}
;(async () => {
  const browser = await L.chromium.launch()
  for (const vp of ['desktop', 'phone', 'small']) {
    const touch = vp !== 'desktop'
    const { ctx, page } = await L.open(browser, { theme: 'light', vp, touch })
    const tap = l => touch ? l.tap() : l.click()
    const go = async (v) => { await page.goto(`${BASE}/${v}/${L.DATE}`, { waitUntil: 'networkidle' }); await page.waitForTimeout(700) }
    const pre = tagName === 'demo' ? 'form' : tagName
    await go('day')
    await tap(page.locator('[data-day-column] [data-event]', { hasText: 'Бриф по проекту' })); await page.waitForTimeout(700)
    out[`edit-day-${vp}`] = await page.evaluate(dialogInfo); await page.screenshot({ path: L.shot(`${pre}-edit-day-${vp}.png`) })
    await page.keyboard.press('Escape'); await page.waitForTimeout(300)
    await go('week')
    await tap(page.locator('[data-day-column] [data-event]', { hasText: /Планёрка/ }).last()); await page.waitForTimeout(700)
    out[`edit-week-${vp}`] = await page.evaluate(dialogInfo); await page.screenshot({ path: L.shot(`${pre}-edit-week-${vp}.png`) })
    await page.keyboard.press('Escape'); await page.waitForTimeout(300)
    await tap(page.locator('button[aria-label="Новое событие"]:visible').first()); await page.waitForTimeout(500)
    await tap(page.locator('[role=dialog] button', { hasText: 'Новое событие' })); await page.waitForTimeout(900)
    out[`create-week-${vp}`] = await page.evaluate(dialogInfo); await page.screenshot({ path: L.shot(`${pre}-create-week-${vp}.png`) })
    await page.keyboard.press('Escape'); await page.waitForTimeout(400)
    await go('month')
    await tap(page.locator('.grid.grid-cols-7 button:not([data-event])').filter({ hasText: /\+5|Ещё 5/ }).first()); await page.waitForTimeout(600)
    out[`more-month-${vp}`] = await page.evaluate(dialogInfo); await page.screenshot({ path: L.shot(`${pre}-more-month-${vp}.png`) })
    await page.keyboard.press('Escape'); await page.waitForTimeout(300)
    // цели нажатия в шапке
    out[`targets-${vp}`] = await page.evaluate(() => [...document.querySelectorAll('header button, header a, header [role=tab], .lg\\:hidden.absolute a, .lg\\:hidden.absolute button')].filter(x => x.getBoundingClientRect().width > 0).map(x => ({ t: (x.getAttribute('aria-label') || x.textContent.trim()).slice(0, 20), w: Math.round(x.getBoundingClientRect().width), h: Math.round(x.getBoundingClientRect().height) })))
    // год: ширина колонки против ширины цифр
    await go('year')
    out[`year-${vp}`] = await page.evaluate(() => { const g = document.querySelector('section[data-month="12"] .grid.mt-1'); const as = [...g.querySelectorAll('a')]; const a = as.find(x => x.textContent.trim() === '28'); const r = document.createRange(); r.selectNodeContents(a); const tr = r.getBoundingClientRect(); const col = parseFloat(getComputedStyle(g).gridTemplateColumns); const a2 = as.find(x => x.textContent.trim() === '29'); const r2 = document.createRange(); r2.selectNodeContents(a2); return { colWidth: +col.toFixed(1), cellW: +a.getBoundingClientRect().width.toFixed(1), cellH: +a.getBoundingClientRect().height.toFixed(1), textW: +tr.width.toFixed(1), fontSize: getComputedStyle(a).fontSize, gapBetweenTexts: +(r2.getBoundingClientRect().left - tr.right).toFixed(1), monthLinkOverlay: !!document.querySelector('section a.absolute.inset-0') && getComputedStyle(document.querySelector('section a.absolute.inset-0')).display }})
    await page.screenshot({ path: L.shot(`${pre}-year-${vp}.png`) })
    await ctx.close()
  }
  L.save(`forms-${tagName}.json`, out)
  for (const [k, v] of Object.entries(out)) console.log(k, JSON.stringify(v).slice(0, 900))
  await browser.close()
})()
