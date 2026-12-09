# Замеры

Готовые фрагменты для Playwright (`page.evaluate`) и консоли браузера. Каждый возвращает данные, которые можно положить в отчёт. Номера правил — из [стандарта](https://b24-ui.bx-shef.by/raw/docs/getting-started/theme/design-quality.md).

## Матрица экранов

```js
const { chromium } = require('playwright')

const WIDTHS = [320, 360, 390, 430, 767, 768, 1024, 1440]
const THEMES = ['light', 'dark']

async function run(urls) {
  const browser = await chromium.launch()
  const rows = []
  for (const url of urls) for (const width of WIDTHS) for (const theme of THEMES) {
    const context = await browser.newContext({
      viewport: { width, height: width < 768 ? 640 : 900 },
      colorScheme: theme,
      hasTouch: width < 768
    })
    const page = await context.newPage()
    const errors = []
    page.on('console', m => m.type() === 'error' && errors.push(m.text()))
    page.on('pageerror', e => errors.push(String(e)))
    const response = await page.goto(url, { waitUntil: 'networkidle' })
    // Тема часто задаётся классом, а не системной настройкой
    await page.evaluate(t => document.documentElement.classList.toggle('dark', t === 'dark'), theme)
    rows.push({ url, width, theme, status: response?.status(), errors, ...(await page.evaluate(overflow)) })
    await page.screenshot({ path: `shots/${encodeURIComponent(url)}-${width}-${theme}.png` })
    await context.close()
  }
  await browser.close()
  return rows
}
```

Проверьте, как тема включается в проверяемом приложении: класс `dark` на `html`, атрибут или сохранённая настройка. Снимок подтверждает, что тема действительно сменилась.

## Горизонтальная прокрутка и элементы за краем (`DQ-LAY-01`, `DQ-LAY-02`)

```js
function overflow() {
  const vw = window.innerWidth
  const root = document.scrollingElement
  const offenders = []
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect()
    if (!r.width || !r.height) continue
    const style = getComputedStyle(el)
    if (style.visibility === 'hidden' || style.display === 'none') continue
    if (r.right > vw + 1 || r.left < -1) {
      // элемент внутри собственной прокручиваемой области — не нарушение (DQ-LAY-03)
      let p = el.parentElement, scrolled = false
      while (p && p !== document.body) {
        const o = getComputedStyle(p).overflowX
        if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') { scrolled = true; break }
        p = p.parentElement
      }
      if (!scrolled) offenders.push({ tag: el.tagName, cls: String(el.className).slice(0, 80), left: Math.round(r.left), right: Math.round(r.right) })
    }
  }
  return { viewport: vw, scrollWidth: root.scrollWidth, pageOverflow: root.scrollWidth > vw, offenders: offenders.slice(0, 20) }
}
```

`pageOverflow: true` — нарушение `DQ-LAY-01`. Список `offenders` показывает, какой элемент его вызывает.

## Контраст (`DQ-CLR-01` — `DQ-CLR-04`)

```js
function contrast(selector) {
  const parse = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/)
    if (!m) return null
    const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number)
    return { r, g, b, a }
  }
  const lum = ({ r, g, b }) => {
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
  }
  const over = (top, bottom) => ({
    r: top.r * top.a + bottom.r * (1 - top.a),
    g: top.g * top.a + bottom.g * (1 - top.a),
    b: top.b * top.a + bottom.b * (1 - top.a),
    a: 1
  })
  const el = document.querySelector(selector)
  if (!el) return { selector, error: 'not found' }
  // фактический фон: собрать полупрозрачные слои до первого непрозрачного
  const layers = []
  for (let n = el; n; n = n.parentElement) {
    const bg = parse(getComputedStyle(n).backgroundColor)
    if (bg && bg.a > 0) { layers.push(bg); if (bg.a === 1) break }
  }
  let bg = { r: 255, g: 255, b: 255, a: 1 }
  for (const layer of layers.reverse()) bg = over(layer, bg)
  const style = getComputedStyle(el)
  const fg = over(parse(style.color), bg)
  const [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a)
  const size = parseFloat(style.fontSize)
  const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700)
  const ratio = Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100
  return { selector, ratio, required: large ? 3 : 4.5, pass: ratio >= (large ? 3 : 4.5), color: style.color, fontSize: size }
}
```

Ограничения: фрагмент понимает цвета в виде `rgb()` и `rgba()`; фон-градиент, картинку и цвет в `oklch()` или `color-mix()` он не разберёт — такие пары замеряйте пипеткой по снимку. Для состояний сначала приведите элемент в состояние: `page.hover(selector)`, `page.focus(selector)`, переход на страницу активного пункта.

Сплошная проверка обычного состояния — axe-core:

```js
const { AxeBuilder } = require('@axe-core/playwright')
const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
```

## Цели нажатия (`DQ-TCH-01`, `DQ-TCH-02`, `DQ-SP-02`)

```js
function touchTargets(min = 44) {
  const sel = 'a[href], button, [role="button"], [role="tab"], [role="menuitem"], [role="switch"], [role="checkbox"], input:not([type="hidden"]), select, textarea, summary'
  const small = []
  for (const el of document.querySelectorAll(sel)) {
    const r = el.getBoundingClientRect()
    if (!r.width || !r.height) continue
    if (getComputedStyle(el).visibility === 'hidden' || el.closest('[aria-hidden="true"]')) continue
    if (r.width < min || r.height < min) {
      small.push({ tag: el.tagName, name: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height) })
    }
  }
  return { min, count: small.length, small: small.slice(0, 40) }
}
```

Запускайте на ширине меньше 768. Ссылка внутри абзаца текста — исключение WCAG: её высоту задаёт строка. Перед тем как записать нарушение, проверьте, не расширена ли область нажатия псевдоэлементом или отступом родителя.

## Удержание фокуса в оверлее (`DQ-OVL-06`, `DQ-OVL-07`)

```js
async function focusTrap(page, openSelector, dialogSelector = '[role="dialog"]') {
  await page.focus(openSelector)
  await page.keyboard.press('Enter')
  await page.waitForSelector(dialogSelector)
  let escaped = 0
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press('Tab')
    const inside = await page.evaluate(s => !!document.activeElement?.closest(s), dialogSelector)
    if (!inside) escaped++
  }
  await page.keyboard.press('Escape')
  await page.waitForTimeout(400)
  const closed = (await page.locator(dialogSelector).count()) === 0
  const returned = await page.evaluate(s => document.activeElement === document.querySelector(s), openSelector)
  return { escaped, closedByEsc: closed, focusReturned: returned }
}
```

Норма: `escaped: 0`, `closedByEsc: true`, `focusReturned: true`.

## Вид оверлея по ширине (`DQ-OVL-01`, `DQ-OVL-02`, `DQ-OVL-05`)

```js
function overlayMode(dialogSelector = '[role="dialog"]') {
  const el = document.querySelector(dialogSelector)
  if (!el) return { error: 'not open' }
  const r = el.getBoundingClientRect()
  const vw = window.innerWidth, vh = window.innerHeight
  const bottom = Math.abs(vh - r.bottom) <= 24
  const fullWidth = r.width >= vw - 32
  const mode = bottom && fullWidth && r.top > 0 ? 'sheet'
    : (Math.abs(r.left) <= 24 || Math.abs(vw - r.right) <= 24) && r.height >= vh - 48 && !fullWidth ? 'side'
    : Math.abs((r.left + r.right) / 2 - vw / 2) <= 8 && !bottom ? 'center'
    : 'other'
  return {
    viewport: [vw, vh],
    rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
    mode,
    fits: r.left >= 0 && r.top >= 0 && r.right <= vw + 1 && r.bottom <= vh + 1,
    expected: vw < 768 ? 'sheet' : 'center | side'
  }
}
```

На странице бывает несколько элементов с `role="dialog"` (например, полоса согласия на cookie): передавайте точный селектор проверяемого оверлея, иначе замер относится к первому найденному.

Ожидание: меньше 768 px — `sheet`; от 768 — `center` у `B24Modal`, `side` у `B24Slideover`. `fits: false` — нарушение `DQ-OVL-05` на любой ширине.

## Блокировка прокрутки под оверлеем (`DQ-OVL-08`)

```js
const before = await page.evaluate(() => scrollY)
await page.mouse.wheel(0, 600)
const after = await page.evaluate(() => scrollY)
// норма: before === after
```

## Плавающие панели (`DQ-POP-01`)

```js
function popupWidths() {
  const sel = '[role="menu"], [role="listbox"], [role="tooltip"], [data-reka-popper-content-wrapper], [data-slot="content"]'
  return [...document.querySelectorAll(sel)].map((el) => {
    const r = el.getBoundingClientRect()
    return { role: el.getAttribute('role'), width: Math.round(r.width), left: Math.round(r.left), right: Math.round(r.right), fits: r.left >= 0 && r.right <= window.innerWidth + 1 }
  }).filter(p => p.width > 0)
}
```

## Уменьшенное движение (`DQ-MOT-01`)

```js
const context = await browser.newContext({ reducedMotion: 'reduce' })
// после открытия оверлея:
const duration = await page.evaluate(() => getComputedStyle(document.querySelector('[role="dialog"]')).animationDuration)
```

## Ссылки навигации (`DQ-NAV-03`)

```js
const links = await page.evaluate(() => [...new Set([...document.querySelectorAll('nav a[href], header a[href], footer a[href]')].map(a => a.href))])
const statuses = []
for (const href of links.filter(h => h.startsWith(new URL(page.url()).origin))) {
  const res = await page.request.get(href)
  statuses.push({ href, status: res.status() })
}
```

## Что сохранять

- `matrix.json` — строки матрицы с `status`, `errors`, `pageOverflow`, `offenders`;
- снимки по ячейкам матрицы и по каждому замечанию;
- отчёт axe-core по маршрутам и темам;
- замеры контраста состояний и целей нажатия;
- версию библиотеки и ревизию кода, на которых всё снято.
