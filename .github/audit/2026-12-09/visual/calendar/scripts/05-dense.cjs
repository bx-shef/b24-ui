// Насыщенный день: 3 события «аудит N» через «Быстрое событие» (сессия демо своя, по cookie calendar-session),
// съёмка дня и недели, затем удаление через контекстное меню и проверка, что их не осталось.
const L = require('./lib.cjs')
;(async () => {
  const browser = await L.chromium.launch()
  const log = { created: [], shots: [], deleted: [], left: null }
  const { ctx, page } = await L.open(browser, { theme: 'light', vp: 'desktop' })
  await L.go(page, 'day')
  for (const [i, t] of [[1, '9:15'], [2, '9:45'], [3, '10:00']]) {
    await page.locator('button[aria-label="Новое событие"]:visible').first().click()
    await page.waitForTimeout(400)
    const input = page.locator('[role=dialog] input[placeholder^="Замер"]')
    await input.fill(`аудит ${i} сегодня в ${t}`)
    await page.screenshot({ path: L.shot(`dense-quick-input-${i}.png`), clip: { x: 0, y: 0, width: 900, height: 420 } })
    await input.press('Enter')
    await page.waitForTimeout(1200)
    await page.screenshot({ path: L.shot(`dense-after-quick-${i}.png`) })
    await page.keyboard.press('Enter'); await page.waitForTimeout(900)
    log.created.push(await page.locator('[data-day-column] [data-event]', { hasText: `аудит ${i}` }).count())
  }
  const state = await ctx.storageState()
  const events = async () => page.evaluate(async () => (await (await fetch('/api/events?start=2026-12-09T00:00:00&end=2026-12-10T00:00:00')).json()).map(e => `${e.title} ${e.start.slice(11, 16)}-${e.end.slice(11, 16)} ${e.calendarId}`))
  log.eventsToday = await events()
  for (const theme of L.THEMES) for (const vp of ['desktop', 'phone', 'small']) {
    const touch = vp !== 'desktop'
    const c = await browser.newContext({ viewport: L.VIEWPORTS[vp], deviceScaleFactor: 2, colorScheme: theme, locale: 'ru-RU', timezoneId: 'Europe/Minsk', hasTouch: touch, isMobile: touch, storageState: state })
    await c.addInitScript((t) => { try { localStorage.setItem('b24-calendar-color-mode', t) } catch {} }, theme)
    const p = await c.newPage(); await p.clock.setFixedTime(L.NOW)
    for (const view of ['day', 'week', 'month']) {
      await L.go(p, view)
      const n = `dense-${view}-${vp}-${theme}.png`; await p.screenshot({ path: L.shot(n) }); log.shots.push(n)
      if (view !== 'month') log[`clip-${view}-${vp}-${theme}`] = await p.evaluate(() => [...document.querySelectorAll('[data-day-column][data-date="2026-12-09"] [data-event]')].map((e) => { const t = e.querySelector('span.font-medium'); const b = e.getBoundingClientRect(); return { title: t.textContent, w: Math.round(b.width), h: Math.round(b.height), textW: t.clientWidth, fullW: t.scrollWidth, clipped: t.scrollWidth > t.clientWidth } }))
    }
    await c.close()
  }
  // Удаление
  await L.go(page, 'day')
  for (let i = 1; i <= 3; i++) {
    const e = page.locator('[data-day-column] [data-event]', { hasText: `аудит ${i}` }).first()
    if (!(await e.count())) { log.deleted.push('нет ' + i); continue }
    await e.click({ button: 'right' }); await page.waitForTimeout(400)
    await page.locator('[role=menuitem]', { hasText: 'Удалить' }).click(); await page.waitForTimeout(900)
    log.deleted.push('аудит ' + i)
  }
  await page.screenshot({ path: L.shot('dense-after-delete.png') })
  await L.go(page, 'day')
  log.left = (await events()).filter(e => e.includes('аудит'))
  L.save('dense-log.json', log)
  console.log(JSON.stringify(log, null, 1).slice(0, 6000))
  await browser.close()
})()
