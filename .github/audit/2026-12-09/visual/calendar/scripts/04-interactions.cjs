// Поповер события, контекстное меню, меню «+», форма создания, «Ещё N», поиск, меню пользователя,
// боковая панель на телефоне, пустые состояния, наведение и фокус. shots/ix-<имя>-<vp>-<theme>.png
const L = require('./lib.cjs')
const log = []
const only = process.argv[2]

async function step(name, fn) {
  try { const r = await fn(); log.push({ name, ok: true, ...(r || {}) }); console.log('ok ', name, r ? JSON.stringify(r).slice(0, 300) : '') } catch (e) { log.push({ name, ok: false, error: String(e).slice(0, 300) }); console.log('ERR', name, String(e).slice(0, 300)) }
}
const rectOf = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height } }, sel)
const POP = '[data-slot=content][role=dialog], [role=dialog]'

;(async () => {
  const browser = await L.chromium.launch()
  for (const theme of L.THEMES) for (const vp of ['desktop', 'phone']) {
    if (only && only !== vp) continue
    const touch = vp === 'phone'
    const { ctx, page } = await L.open(browser, { theme, vp, touch })
    const S = n => L.shot(`ix-${n}-${vp}-${theme}.png`)
    const tag = n => `${n}-${vp}-${theme}`
    const tap = async (loc) => touch ? loc.tap() : loc.click()

    await L.go(page, 'day')
    await step(tag('event-hover'), async () => { if (touch) return; await page.locator('[data-day-column] [data-event]', { hasText: 'Бриф по проекту' }).hover(); await page.waitForTimeout(300); await page.screenshot({ path: S('event-hover') }) })
    await step(tag('event-focus'), async () => { if (touch) return; await page.mouse.move(5, 5); const e = page.locator('[data-day-column] [data-event]', { hasText: 'Бриф по проекту' }); await e.focus(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); await page.waitForTimeout(300); await page.screenshot({ path: S('event-focus') }) })
    await step(tag('event-popover'), async () => {
      await tap(page.locator('[data-day-column] [data-event]', { hasText: 'Бриф по проекту' }))
      await page.waitForTimeout(700)
      await page.screenshot({ path: S('event-popover') })
      return await page.evaluate(() => {
        const d = document.querySelector('[role=dialog]'); if (!d) return { dialog: false }
        const b = d.getBoundingClientRect(); const s = getComputedStyle(d)
        const btns = [...d.querySelectorAll('button')].filter(x => x.getBoundingClientRect().width > 0).map(x => ({ t: (x.textContent.trim() || x.getAttribute('aria-label') || '').slice(0, 30), w: Math.round(x.getBoundingClientRect().width), h: Math.round(x.getBoundingClientRect().height), bg: getComputedStyle(x).backgroundColor, color: getComputedStyle(x).color }))
        const inputs = [...d.querySelectorAll('input,textarea,[role=spinbutton]')].slice(0, 30).map(x => ({ tag: x.tagName, ph: x.getAttribute('placeholder'), aria: x.getAttribute('aria-label'), fs: getComputedStyle(x).fontSize, h: Math.round(x.getBoundingClientRect().height) }))
        return { dialog: true, rect: [b.x, b.y, b.width, b.height].map(Math.round), bg: s.backgroundColor, radius: s.borderRadius, shadow: s.boxShadow.slice(0, 120), backdrop: s.backdropFilter, btns, inputs: inputs.slice(0, 12), vw: innerWidth, vh: innerHeight }
      })
    })
    await step(tag('event-popover-calendar-select'), async () => { await tap(page.locator('[role=dialog] [aria-label="Календарь"]')); await page.waitForTimeout(500); await page.screenshot({ path: S('event-popover-select') }); await page.keyboard.press('Escape'); await page.waitForTimeout(300) })
    await step(tag('event-popover-datepicker'), async () => { await tap(page.locator('[role=dialog] [aria-label="Выбрать дату начала"]')); await page.waitForTimeout(500); await page.screenshot({ path: S('event-popover-datepicker') }); await page.keyboard.press('Escape'); await page.waitForTimeout(300) })
    await page.keyboard.press('Escape'); await page.waitForTimeout(400)
    await step(tag('context-menu'), async () => { if (touch) return; await page.locator('[data-day-column] [data-event]', { hasText: 'Проверка эскизов' }).click({ button: 'right' }); await page.waitForTimeout(500); await page.screenshot({ path: S('context-menu') }); const items = await page.locator('[role=menuitem]').allTextContents(); await page.keyboard.press('Escape'); return { items } })

    await step(tag('new-menu'), async () => {
      await L.go(page, 'week')
      await tap(page.locator('button[aria-label="Новое событие"]:visible').first()); await page.waitForTimeout(600)
      await page.screenshot({ path: S('new-menu') })
    })
    await step(tag('create-form'), async () => {
      await tap(page.locator('[role=dialog] button', { hasText: 'Новое событие' })); await page.waitForTimeout(900)
      await page.screenshot({ path: S('create-form') })
      const r = await page.evaluate(() => { const d = document.querySelector('[role=dialog]'); if (!d) return { dialog: false }; const b = d.getBoundingClientRect(); return { dialog: true, rect: [b.x, b.y, b.width, b.height].map(Math.round), btns: [...d.querySelectorAll('button')].filter(x => x.getBoundingClientRect().width > 0).map(x => (x.textContent.trim() || x.getAttribute('aria-label') || '').slice(0, 30)) } })
      await page.keyboard.press('Escape'); await page.waitForTimeout(500)
      await page.screenshot({ path: S('create-form-after-escape') })
      return r
    })

    await step(tag('month-more'), async () => {
      await L.go(page, 'month')
      await tap(page.locator('.grid.grid-cols-7 button:not([data-event])').filter({ hasText: /\+5|Ещё 5/ }).first()); await page.waitForTimeout(600)
      await page.screenshot({ path: S('month-more') }); await page.keyboard.press('Escape')
    })
    await step(tag('month-chip-popover'), async () => { await page.waitForTimeout(300); await tap(page.locator('.grid.grid-cols-7 [data-event]', { hasText: 'Форум мебельщиков' }).first()); await page.waitForTimeout(700); await page.screenshot({ path: S('month-chip-popover') }); await page.keyboard.press('Escape'); await page.waitForTimeout(300) })

    if (!touch) {
      await step(tag('search'), async () => { await page.locator('button', { hasText: 'Поиск' }).first().click(); await page.waitForTimeout(600); await page.screenshot({ path: S('search') }); await page.keyboard.type('план'); await page.waitForTimeout(900); await page.screenshot({ path: S('search-results') }); await page.keyboard.press('Escape'); await page.waitForTimeout(300) })
      await step(tag('user-menu'), async () => { await page.locator('button', { hasText: 'Мастерская' }).first().click(); await page.waitForTimeout(500); await page.screenshot({ path: S('user-menu') }); await page.keyboard.press('Escape'); await page.waitForTimeout(300) })
      await step(tag('about-menu'), async () => { await page.locator('button', { hasText: 'О шаблоне' }).first().click(); await page.waitForTimeout(500); await page.screenshot({ path: S('about-menu') }); await page.keyboard.press('Escape'); await page.waitForTimeout(300) })
      await step(tag('tooltip-nav'), async () => { await page.locator('header a[aria-label="Вперёд"]').hover(); await page.waitForTimeout(900); await page.screenshot({ path: S('tooltip-nav'), clip: { x: 1040, y: 0, width: 400, height: 140 } }) })
    } else {
      await step(tag('sidebar'), async () => { await page.locator('button[aria-label="Открыть меню"]').tap(); await page.waitForTimeout(800); await page.screenshot({ path: S('sidebar') }); await page.keyboard.press('Escape'); await page.waitForTimeout(400) })
    }

    // Пустые состояния
    await step(tag('empty-day'), async () => { await L.go(page, 'day', '2026-12-26'); await page.screenshot({ path: S('empty-day') }) })
    await step(tag('empty-week'), async () => {
      await ctx.addCookies([{ name: 'hidden-calendars', value: encodeURIComponent(JSON.stringify(['work', 'personal', 'side-project'])), domain: 'calendar.templates.bx-shef.by', path: '/' }])
      await L.go(page, 'week'); await page.screenshot({ path: S('empty-week') })
      await L.go(page, 'month'); await page.screenshot({ path: S('empty-month') })
      const body = await page.evaluate(() => document.querySelectorAll('[data-event]').length)
      await ctx.clearCookies({ name: 'hidden-calendars' })
      return { eventsVisible: body }
    })
    // Прошедшая неделя: есть ли отличие прошедших событий
    await step(tag('past-week'), async () => { await L.go(page, 'week', '2026-11-25'); await page.screenshot({ path: S('past-week') }) })
    await ctx.close()
  }
  L.save('interactions-log.json', log)
  await browser.close()
})()
