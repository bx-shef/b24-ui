// Замеры: геометрия и вычисленные стили → data/probes-<view>-<vp>-<theme>.json + снимок dsf=1
// Пиксели потом читает scripts/03-pixels.py (реально отрисованный цвет, с учётом стекла и прозрачностей).
const L = require('./lib.cjs')

const collect = (view) => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1
  const cx = cv.getContext('2d', { willReadFrequently: true })
  const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], +(d[3] / 255).toFixed(3)] }
  const r = (el) => { const b = el.getBoundingClientRect(); return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) } }
  const txt = (el, name, extra = {}) => {
    if (!el) return null
    const s = getComputedStyle(el)
    let op = 1; for (let n = el; n && n.nodeType === 1; n = n.parentElement) op *= parseFloat(getComputedStyle(n).opacity)
    return { name, text: (el.textContent || '').trim().slice(0, 40), rect: r(el), color: rgba(s.color), colorRaw: s.color, opacity: +op.toFixed(3), fontSize: s.fontSize, fontWeight: s.fontWeight, lineHeight: s.lineHeight, cls: (el.getAttribute('class') || '').slice(0, 200), ...extra }
  }
  const box = (el, name) => { if (!el) return null; const s = getComputedStyle(el); return { name, rect: r(el), bgRaw: s.backgroundColor, bg: rgba(s.backgroundColor), borderRaw: s.borderTopColor, radius: s.borderRadius, shadow: s.boxShadow.slice(0, 160), cls: (el.getAttribute('class') || '').slice(0, 200) } }
  const vis = (el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < innerHeight }
  const out = { view, texts: [], boxes: [], lines: [], vars: {} }
  const root = getComputedStyle(document.documentElement)
  for (const v of ['--ui-color-divider-default', '--ui-color-bg-content-primary', '--ui-color-base-1', '--ui-color-base-50', '--ui-color-base-60', '--weekend-bg', '--glass-bg', '--ui-bg', '--ui-bg-elevated', '--ui-primary', '--ui-color-accent-main-primary', '--calendar-bg-light', '--calendar-bg-dark', '--ui-color-divider-accent', '--ui-border-accented', '--color-info', '--color-success', '--color-warning']) out.vars[v] = root.getPropertyValue(v).trim()
  const push = (arr, v) => v && arr.push(v)

  // Шапка
  const header = document.querySelector('header')
  push(out.boxes, box(header, 'header'))
  const h1 = document.querySelector('h1')
  if (h1) { push(out.texts, txt(h1.children[0], 'title-month')); if (h1.children[1] && vis(h1.children[1])) push(out.texts, txt(h1.children[1], 'title-year')) }
  const tablist = document.querySelector('[role=tablist]')
  if (tablist) {
    push(out.boxes, box(tablist, 'tabs-list'))
    tablist.querySelectorAll('[role=tab]').forEach((t) => { const a = t.getAttribute('aria-selected') === 'true'; push(out.texts, txt(t, a ? 'tab-active' : 'tab-inactive')); push(out.boxes, box(t, a ? 'tab-active-box' : 'tab-inactive-box')) })
    const ind = [...tablist.children].find(c => c.getAttribute('role') !== 'tab'); if (ind) push(out.boxes, box(ind, 'tabs-indicator'))
  }
  header && header.querySelectorAll('a,button').forEach((b) => { if (b.getAttribute('role') === 'tab' || !vis(b)) return; push(out.boxes, box(b, 'header-btn:' + (b.getAttribute('aria-label') || b.textContent.trim()))); if (b.textContent.trim()) push(out.texts, txt(b, 'header-btn-text:' + b.textContent.trim())) })
  document.querySelectorAll('.lg\\:hidden.absolute a, .lg\\:hidden.absolute button').forEach((b) => { if (vis(b)) push(out.boxes, box(b, 'toolbar-btn:' + (b.getAttribute('aria-label') || b.textContent.trim()))) })

  if (view === 'day' || view === 'week') {
    const cols = [...document.querySelectorAll('[data-day-column]')]
    out.columns = cols.map(c => ({ date: c.dataset.date, rect: r(c), bgRaw: getComputedStyle(c).backgroundColor, borderRaw: getComputedStyle(c).borderLeftColor, borderW: getComputedStyle(c).borderLeftWidth }))
    const hourLines = [...cols[0].querySelectorAll(':scope > div.border-t')].map(l => ({ y: l.getBoundingClientRect().y, borderRaw: getComputedStyle(l).borderTopColor, w: getComputedStyle(l).borderTopWidth }))
    out.hourLines = hourLines.filter(l => l.y > 0 && l.y < innerHeight)
    const lbl = [...document.querySelectorAll('[data-week-grid] > div:first-child > span')].filter(vis)
    lbl.slice(0, 14).forEach(l => push(out.texts, txt(l, 'hour-label')))
    const chrome = document.querySelector('.z-30.glass-material')
    push(out.boxes, box(chrome, 'day-header-band'))
    if (chrome) {
      chrome.querySelectorAll(':scope > .grid:first-child > div').forEach((d, i) => { if (!d.children.length) return; push(out.texts, txt(d.children[0], 'weekday-name')); push(out.texts, txt(d.children[1], d.children[1].className.includes('bg-primary') ? 'weekday-date-today' : 'weekday-date')); if (d.children[1].className.includes('bg-primary')) push(out.boxes, box(d.children[1], 'today-circle')) })
      const allday = chrome.querySelector(':scope > .grid:nth-child(2) > span'); push(out.texts, txt(allday, 'allday-label'))
      push(out.boxes, box(chrome.querySelector(':scope > .grid:nth-child(2)'), 'allday-row'))
    }
    document.querySelectorAll('[data-day-column] [data-event]').forEach((e) => {
      if (!vis(e)) return
      const sp = e.querySelectorAll(':scope > span')
      const b = box(e, 'event-block'); b.title = sp[1]?.textContent.trim(); b.stripe = getComputedStyle(sp[0]).backgroundColor; b.stripeRgba = rgba(b.stripe); b.padding = getComputedStyle(e).padding; push(out.boxes, b)
      push(out.texts, txt(sp[1], 'event-title', { clipped: sp[1].scrollWidth > sp[1].clientWidth, clientW: sp[1].clientWidth, scrollW: sp[1].scrollWidth }))
      if (sp[2] && !sp[2].hasAttribute('data-resize-handle')) push(out.texts, txt(sp[2], 'event-time', { clipped: sp[2].scrollWidth > sp[2].clientWidth, clientW: sp[2].clientWidth, scrollW: sp[2].scrollWidth }))
    })
    document.querySelectorAll('.z-30 [data-event]').forEach((e) => { if (!vis(e)) return; push(out.boxes, box(e, 'allday-chip')); push(out.texts, txt(e.querySelector('span.font-medium'), 'allday-chip-title')); const ic = e.querySelector('span span, span svg'); })
    const now = document.querySelector('.border-error.border-t-2')
    if (now) { const b = box(now, 'now-line'); b.borderW = getComputedStyle(now).borderTopWidth; push(out.boxes, b); push(out.boxes, box(now.firstElementChild, 'now-dot')) }
  }
  if (view === 'month') {
    const cells = [...document.querySelectorAll('.grid.grid-cols-7 > div[data-date]')].filter(vis)
    out.cells = cells.slice(0, 49).map(c => { const s = getComputedStyle(c); return { date: c.dataset.date, rect: r(c), bgRaw: s.backgroundColor, bL: s.borderLeftColor, bLw: s.borderLeftWidth, bB: s.borderBottomColor, bBw: s.borderBottomWidth, cls: c.className } })
    const band = document.querySelector('.z-30.glass-material')
    push(out.boxes, box(band, 'weekday-band'))
    band && [...band.children].forEach(s => push(out.texts, txt(s, 'weekday-name')))
    document.querySelectorAll('.grid.grid-cols-7 > a').forEach((a) => { if (!vis(a)) return; const c = a.className; const kind = c.includes('bg-primary') ? 'date-today' : c.includes('text-dimmed') ? 'date-other-month' : 'date'; push(out.texts, txt(a, kind)); if (kind === 'date-today') push(out.boxes, box(a, 'today-circle')) })
    document.querySelectorAll('.grid.grid-cols-7 [data-event]').forEach((e) => {
      if (!vis(e)) return
      const b = box(e, e.querySelector('svg, [class*=i-bx24]') ? 'allday-chip' : 'chip'); b.padding = getComputedStyle(e).padding; push(out.boxes, b)
      const dot = e.querySelector(':scope > span:first-child'); if (dot && vis(dot)) push(out.boxes, box(dot, 'chip-dot'))
      const t = e.querySelector('span.font-medium'); push(out.texts, txt(t, b.name + '-title', { clipped: t.scrollWidth > t.clientWidth, clientW: t.clientWidth, scrollW: t.scrollWidth }))
      const tm = e.querySelector('[data-time]'); if (tm && vis(tm)) push(out.texts, txt(tm, 'chip-time'))
    })
    document.querySelectorAll('.grid.grid-cols-7 button:not([data-event])').forEach((b) => { if (vis(b)) { push(out.boxes, box(b, 'more-button')); push(out.texts, txt(b, 'more-button-text')) } })
  }
  if (view === 'year') {
    document.querySelectorAll('section').forEach((s) => {
      if (!vis(s)) return
      const m = +s.dataset.month
      if (![11, 12].includes(m)) return
      push(out.texts, txt(s.querySelector('a'), m === 12 ? 'month-title-current' : 'month-title'))
      const wd = s.querySelector('.grid.grid-cols-7 span'); if (wd && vis(wd)) push(out.texts, txt(wd, 'weekday-letter'))
      s.querySelectorAll('.grid.grid-cols-7 a').forEach((a) => { const d = +a.textContent; if (m === 12 && [8, 9, 12].includes(d)) { const t = txt(a, d === 9 ? 'date-today' : d === 12 ? 'date-weekend' : 'date'); t.bgRaw = getComputedStyle(a).backgroundColor; t.ariaCurrent = a.getAttribute('aria-current'); push(out.texts, t); push(out.boxes, box(a, 'cell-' + d)) } })
    })
  }
  // Боковая панель (desktop)
  const side = document.querySelector('aside, [data-slot=sidebar], nav')
  document.querySelectorAll('[role=checkbox]').forEach((c) => { if (vis(c)) { const b = box(c, 'calendar-checkbox'); b.label = c.closest('div')?.parentElement?.textContent.trim().slice(0, 30); push(out.boxes, b) } })
  return out
}

;(async () => {
  const browser = await L.chromium.launch()
  const only = process.argv[2]
  for (const theme of L.THEMES) {
    for (const vp of ['desktop', 'phone']) {
      const { ctx, page } = await L.open(browser, { theme, vp, dsf: 1, touch: vp === 'phone' })
      for (const view of L.VIEWS) {
        if (only && only !== view) continue
        await L.go(page, view)
        const data = await page.evaluate(collect, view)
        data.theme = theme; data.vp = vp
        const file = `probe-${view}-${vp}-${theme}.png`
        await page.screenshot({ path: L.ROOT + '/data/' + file })
        data.screenshot = file
        L.save(`probes-${view}-${vp}-${theme}.json`, data)
        console.log(view, vp, theme, 'texts', data.texts.length, 'boxes', data.boxes.length)
      }
      await ctx.close()
    }
  }
  await browser.close()
})()
