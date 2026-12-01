#!/usr/bin/env node
// Общий контракт трёх сайтов семейства в браузере (bx-shef/b24-ui#193).
//
// Спецификация — .github/contributing/site-contract.md: что проверяется и почему. Здесь — только то,
// что видно в живом браузере и чего не держат test/smoke/run.mjs (запуск пакета) и test/utils/docs-*
// (исходники сайта: переключатель #116, canonical и SEO #148, раскладка #155).
//
//     node test/smoke/site-contract.mjs --url http://127.0.0.1:3000 --site ui \
//       [--origin https://b24-ui.bx-shef.by] [--widths 360,768,1440] [--chat auto|required|off] \
//       [--screens <каталог>] [--screen-widths 390,1440]
//
// --url     — где открыт сайт (локальная сборка или прод);
// --site    — профиль: ui | sdk | icons (расхождения сайтов — параметрами профиля, не исключениями в коде);
// --origin  — какой адрес ждём в canonical и sitemap (по умолчанию — origin из --url);
// --chat    — чат «Спросить AI»: required — кнопка обязана быть, auto — проверяем, если есть, off — не трогаем;
// --screens — сохранить снимки главной (ширина × тема) в каталог.
//
// Браузер: playwright-core из node_modules или из PLAYWRIGHT_CORE (путь к пакету — так CI сайта не ставит
// зависимости репозитория); Chrome — CHROME_PATH, иначе Chromium Playwright.
// Код выхода 1 — хоть одна проверка FAIL.
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_CORE ? resolve(process.env.PLAYWRIGHT_CORE) : 'playwright-core')

// ── Параметры ───────────────────────────────────────────────────────────────

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => {
  if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : 'true'])
  return acc
}, []))

const UI_VIBECODING = 'https://b24-ui.bx-shef.by/vibecoding/'
const FAMILY = [
  { label: 'UI', host: 'b24-ui.bx-shef.by' },
  { label: 'JS SDK', host: 'b24-js-sdk.bx-shef.by' },
  { label: 'Icons', host: 'b24-icons.bx-shef.by' }
]

/**
 * Профили сайтов. canonical: slash — путь со слешем на конце (UI), noslash — без слеша, главная без «/» (SDK),
 * asis — как в адресе страницы (Icons: «/», «/icons/», «/ai»).
 */
const PROFILES = {
  ui: { canonical: 'slash', chat: 'required', pages: ['/', '/docs/getting-started/'], raw: '/raw/docs/getting-started.md' },
  sdk: { canonical: 'noslash', chat: 'auto', pages: ['/', '/docs/actions/batch'], raw: '/raw/index.md' },
  icons: { canonical: 'asis', chat: 'auto', pages: ['/', '/ai'], raw: null }
}

const site = args.site ?? 'ui'
const profile = PROFILES[site]
if (!profile || !args.url) {
  console.error('нужны --url <адрес> и --site ui|sdk|icons')
  process.exit(2)
}
const base = args.url.replace(/\/+$/, '')
const origin = (args.origin ?? new URL(base).origin).replace(/\/+$/, '')
const widths = (args.widths ?? '360,390,768,1024,1280,1440,1536').split(',').map(Number)
const chatMode = args.chat ?? profile.chat
const screens = args.screens && resolve(args.screens)
const screenWidths = args['screen-widths'] ? args['screen-widths'].split(',').map(Number) : widths
const DESKTOP = 1440
const MOBILE = widths.find(w => w < 1024) ?? 390

// ── Отчёт как в run.mjs ─────────────────────────────────────────────────────

const failures = []
function check(name, ok, detail) {
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${name}${ok || detail === undefined ? '' : `\n        ${detail}`}`)
  if (!ok) failures.push(name)
  return ok
}
function step(name) {
  console.log(`\n${name}`)
}

function canonicalFor(path) {
  if (profile.canonical === 'slash') return origin + (path.endsWith('/') ? path : `${path}/`)
  if (profile.canonical === 'noslash') return origin + (path === '/' ? '' : path.replace(/\/+$/, ''))
  return origin + path
}

// ── Служебные адреса: robots, sitemap, llms, raw ────────────────────────────

async function get(path) {
  try {
    const res = await fetch(base + path, { redirect: 'manual' })
    return { status: res.status, type: res.headers.get('content-type') ?? '', text: await res.text() }
  } catch (error) {
    return { status: 0, type: '', text: String(error) }
  }
}

step(`${site}: служебные адреса (${base})`)
{
  const robots = await get('/robots.txt')
  check('robots.txt — 200, User-agent и Sitemap', robots.status === 200 && /^user-agent:/im.test(robots.text) && /^sitemap:\s*https:\/\/\S+sitemap\.xml/im.test(robots.text), `${robots.status}`)

  const sitemap = await get('/sitemap.xml')
  const locs = [...sitemap.text.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map(m => m[1])
  check('sitemap.xml — 200 и адреса', sitemap.status === 200 && locs.length > 0, `${sitemap.status}, <loc>: ${locs.length}`)
  check(`sitemap.xml содержит главную ${canonicalFor('/')}`, locs.includes(canonicalFor('/')), locs.slice(0, 3).join(' '))
  const foreign = locs.filter(l => !l.startsWith(`${origin}/`) && l !== origin)
  check(`sitemap.xml — только адреса ${origin}`, foreign.length === 0, foreign.slice(0, 3).join(' '))

  const llms = await get('/llms.txt')
  check('llms.txt — 200, Markdown-индекс', llms.status === 200 && /^#\s/m.test(llms.text), `${llms.status}`)
  const full = await get('/llms-full.txt')
  check('llms-full.txt — 200 и полнее индекса', full.status === 200 && full.text.length > llms.text.length, `${full.status}, ${full.text.length} знаков против ${llms.text.length}`)

  if (profile.raw) {
    const raw = await get(profile.raw)
    check(`${profile.raw} — 200, Markdown`, raw.status === 200 && !/text\/html/.test(raw.type) && raw.text.trim().length > 0, `${raw.status} ${raw.type}`)
  } else {
    check('raw-Markdown страницы — у профиля не задан', false, 'нет /raw/…md или аналога (rel="alternate" type="text/markdown")')
  }
}

// ── Браузер ─────────────────────────────────────────────────────────────────

/** Что ищем в шапке: доступное имя — как его посчитал бы диктор, упрощённо. */
const COLLECT = () => {
  const visible = (el) => {
    if (!el.isConnected || el.closest('[hidden],[aria-hidden="true"],[inert]')) return false
    const r = el.getBoundingClientRect()
    const s = getComputedStyle(el)
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'
  }
  const nameOf = (el) => {
    const by = el.getAttribute('aria-labelledby')
    if (by) return by.split(/\s+/).map(id => document.getElementById(id)?.textContent ?? '').join(' ').trim()
    return (el.getAttribute('aria-label') || el.textContent || [...(el.labels ?? [])].map(l => l.textContent).join(' ') || el.getAttribute('title')
      || [...el.querySelectorAll('img[alt],svg title')].map(n => n.getAttribute('alt') ?? n.textContent).join(' ') || '').replace(/\s+/g, ' ').trim()
  }
  const scopes = [document.querySelector('header'), ...document.querySelectorAll('[role="dialog"]')].filter(Boolean)
  const items = []
  for (const scope of scopes) {
    for (const el of scope.querySelectorAll('a,button,[role="button"],span,div')) {
      if (!visible(el)) continue
      const tag = el.tagName.toLowerCase()
      const leaf = el.children.length === 0 || tag === 'a' || tag === 'button'
      if (!leaf) continue
      items.push({ tag, name: nameOf(el), href: el.href ?? '', current: el.getAttribute('aria-current') ?? '' })
    }
  }
  return items
}

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})

async function open(width, theme, path = '/') {
  const context = await browser.newContext({ viewport: { width, height: width < 1024 ? 844 : 900 }, colorScheme: theme, locale: 'ru-RU' })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(String(e).slice(0, 200)))
  const res = await page.goto(base + path, { waitUntil: 'load', timeout: 60_000 })
  await page.waitForLoadState('networkidle', { timeout: 8_000 }).catch(() => {})
  return { context, page, status: res?.status() ?? 0, errors }
}

function header(items, desktop, label) {
  const p = `${label}:`
  const family = items.filter(i => i.tag === 'a' && FAMILY.some(f => f.label === i.name))
  const order = family.map(i => i.name)
  const expected = FAMILY.map(f => f.label)
  const seq = order.filter((n, i) => order.indexOf(n) === i)
  check(`${p} переключатель «UI | JS SDK | Icons» в этом порядке`, seq.join('|') === expected.join('|'), `найдено: ${seq.join(' | ') || 'нет'}`)
  // Свой продукт может вести на свой путь (локальная сборка), соседи — только на свои домены.
  const own = { ui: 'UI', sdk: 'JS SDK', icons: 'Icons' }[site]
  const wrongHost = family.filter((i) => {
    const f = FAMILY.find(x => x.label === i.name)
    return new URL(i.href).host !== f.host && !(f.label === own && new URL(i.href).origin === new URL(base).origin)
  })
  check(`${p} переключатель ведёт на сайты семейства`, family.length > 0 && wrongHost.length === 0, wrongHost.map(i => `${i.name} → ${i.href}`).join(', '))
  check(`${p} текущий продукт отмечен aria-current`, family.some(i => i.current === 'page' || i.current === 'true'))
  check(`${p} бейдж версии vX.Y.Z`, items.some(i => /^v\d+\.\d+\.\d+/.test(i.name)))
  check(`${p} поиск`, items.some(i => /поиск|search/i.test(i.name) && i.tag !== 'a'))
  const create = items.filter(i => i.tag === 'a' && /создать.*\bAI\b/i.test(i.name))
  const createOk = create.some(i => i.href === UI_VIBECODING || (site === 'ui' && new URL(i.href).pathname === '/vibecoding/'))
  check(`${p} «Создать с AI» → ${UI_VIBECODING}`, createOk, create.map(i => i.href).join(', ') || 'ссылки нет')
  if (chatMode !== 'off') {
    const ask = items.some(i => /спросить AI/i.test(i.name))
    if (chatMode === 'required' || ask) check(`${p} «Спросить AI»`, ask)
  }
  check(`${p} переключатель темы`, items.some(i => i.tag !== 'a' && /тем[уаы]|theme|dark|light|режим/i.test(i.name)))
  check(`${p} GitHub`, items.some(i => i.tag === 'a' && /github\.com/.test(i.href)))
  return desktop
}

try {
  // ── Разметка страниц: h1, заголовки, имена, canonical ────────────────────
  for (const path of profile.pages) {
    step(`${site}${path}: разметка (${DESKTOP}, light)`)
    const { context, page, status, errors } = await open(DESKTOP, 'light', path)
    check('страница — 200', status === 200, `${status}`)
    const dom = await page.evaluate(() => {
      const shown = el => !el.closest('[hidden],[aria-hidden="true"]') && getComputedStyle(el).display !== 'none'
      const hs = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(shown).map(h => ({ level: +h.tagName[1], text: h.textContent.trim().slice(0, 60) }))
      const unnamed = [...document.querySelectorAll('a[href],button,[role="button"]')].filter((el) => {
        if (!shown(el) || !el.getClientRects().length) return false
        const by = el.getAttribute('aria-labelledby')
        const name = (by ? by.split(/\s+/).map(id => document.getElementById(id)?.textContent ?? '').join('') : '')
          || el.getAttribute('aria-label') || el.textContent.trim() || el.getAttribute('title')
          || [...(el.labels ?? [])].map(l => l.textContent).join('')
          || [...el.querySelectorAll('img[alt]')].map(i => i.alt).join('')
        return !name?.trim()
      }).map(el => el.outerHTML.slice(0, 120))
      const canon = [...document.querySelectorAll('link[rel="canonical"]')].map(l => l.getAttribute('href'))
      return { hs, unnamed, canon, lang: document.documentElement.lang }
    })
    check('<html lang>', !!dom.lang, 'пусто')
    const h1 = dom.hs.filter(h => h.level === 1)
    check('один h1', h1.length === 1, `h1: ${h1.length} ${h1.map(h => h.text).join(' / ')}`)
    const skips = dom.hs.slice(1).map((h, i) => [dom.hs[i], h]).filter(([a, b]) => b.level > a.level + 1)
    check('заголовки без пропусков уровня', dom.hs[0]?.level === 1 && skips.length === 0,
      skips.slice(0, 3).map(([a, b]) => `h${a.level} «${a.text}» → h${b.level} «${b.text}»`).join('; ') || `первый — h${dom.hs[0]?.level}`)
    check('у ссылок и кнопок есть доступное имя', dom.unnamed.length === 0, `${dom.unnamed.length}: ${dom.unnamed.slice(0, 3).join(' | ')}`)
    check(`canonical — один, ${canonicalFor(path)}`, dom.canon.length === 1 && dom.canon[0] === canonicalFor(path), dom.canon.join(' ') || 'нет')
    check('без ошибок скрипта на странице', errors.length === 0, errors.slice(0, 2).join(' | '))

    if (path === '/') {
      header(await page.evaluate(COLLECT), true, `шапка ${DESKTOP}`)
      const hero = await page.evaluate(() => {
        const h1 = document.querySelector('h1')?.getBoundingClientRect()
        const vibe = [...document.querySelectorAll('main a')].find(a => /\/vibecoding\/?$/.test(new URL(a.href).pathname) && a.getClientRects().length)
        const ai = [...document.querySelectorAll('main h2,main h3')].find(h => /^\s*Для AI\s*$/.test(h.textContent))
        const block = ai && (ai.closest('section') ?? ai.parentElement?.parentElement)
        const actions = block ? [...block.querySelectorAll('a[href],button')].filter(el => el.getClientRects().length) : []
        const text = el => `${el.textContent} ${el.getAttribute('aria-label') ?? ''} ${el.href ?? ''}`
        return {
          h1: h1 && h1.top < innerHeight,
          vibe: vibe && vibe.getBoundingClientRect().top < innerHeight,
          ai: !!ai,
          ask: actions.some(el => /спросить|вопрос|llms|для AI/i.test(text(el))),
          agent: actions.some(el => /mcp|агент|навык/i.test(text(el))),
          create: actions.some(el => /\/vibecoding\/?$/.test(el.href ? new URL(el.href).pathname : ''))
        }
      })
      check('первый экран: h1 виден без прокрутки', !!hero.h1)
      check('первый экран: «Создать приложение с AI» (/vibecoding/) без прокрутки', !!hero.vibe)
      check('блок «Для AI»', hero.ai)
      check('«Для AI»: три пути — спросить, подключить агент, создать приложение', hero.ai && hero.ask && hero.agent && hero.create,
        `спросить: ${hero.ask}, агент: ${hero.agent}, создать: ${hero.create}`)

      // Клавиатура: Tab с начала страницы доходит до основных действий шапки, фокус виден.
      // Фокус «виден», если от него меняется вид самого элемента или ближайших предков (карточка со ссылкой
      // на весь блок рисует кольцо на себе): снимаем стиль в фокусе, без фокуса и возвращаем фокус на место.
      const seen = []
      for (let i = 0; i < 60; i++) {
        await page.keyboard.press('Tab')
        seen.push(await page.evaluate(() => {
          const el = document.activeElement
          if (!el || el === document.body) return null
          const look = () => {
            const out = []
            for (let n = el, d = 0; n && n !== document.body && d < 5; n = n.parentElement, d++) {
              for (const pseudo of [null, '::before', '::after']) {
                const s = getComputedStyle(n, pseudo)
                out.push(s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow, s.borderColor, s.backgroundColor, s.textDecorationLine, s.color)
              }
            }
            return out.join('|')
          }
          const focused = look()
          el.blur()
          const plain = look()
          el.focus({ focusVisible: true })
          return { name: (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40), href: el.href ?? '', ring: focused !== plain }
        }))
      }
      const focused = seen.filter(Boolean)
      const reach = [
        ['поиск', f => /поиск|search/i.test(f.name)],
        ['«Создать с AI»', f => /\/vibecoding\/?$/.test(f.href ? new URL(f.href).pathname : '')],
        ['тема', f => /тем[уаы]|theme|dark|light/i.test(f.name)]
      ]
      for (const [label, test] of reach) check(`клавиатура: Tab доходит до «${label}»`, focused.some(test))
      const noRing = focused.filter(f => !f.ring)
      check('клавиатура: фокус виден (outline или кольцо)', focused.length > 0 && noRing.length === 0,
        `без видимого фокуса: ${[...new Set(noRing.map(f => f.name || f.href))].slice(0, 4).join(' | ')}`)
    }
    await context.close()
  }

  // ── Ширины × темы: overflow, тема, снимки ──────────────────────────────
  if (screens) mkdirSync(screens, { recursive: true })
  for (const theme of ['light', 'dark']) {
    for (const width of widths) {
      step(`${site}: ${width} px, ${theme}`)
      for (const path of profile.pages) {
        const { context, page } = await open(width, theme, path)
        // Тема ставится скриптом color-mode после загрузки — ждём её, а не первый кадр.
        await page.waitForFunction(dark => (document.documentElement.classList.contains('dark') || getComputedStyle(document.documentElement).colorScheme === 'dark') === dark, theme === 'dark', { timeout: 3_000 }).catch(() => {})
        const state = await page.evaluate(() => {
          const root = document.documentElement
          const wide = [...document.querySelectorAll('body *')].filter((el) => {
            const r = el.getBoundingClientRect()
            return r.width > 0 && r.right > innerWidth + 1 && getComputedStyle(el).position !== 'fixed'
              && !el.closest('pre,table,[class*="overflow-x"],[class*="overflow-auto"],[style*="overflow"]')
          }).slice(0, 3).map(el => `${el.tagName.toLowerCase()}.${String(el.className).split(' ').slice(0, 2).join('.')} (${Math.round(el.getBoundingClientRect().right)})`)
          return { overflow: root.scrollWidth - root.clientWidth, wide, dark: root.classList.contains('dark') || getComputedStyle(root).colorScheme === 'dark' }
        })
        check(`${path}: нет горизонтального overflow`, state.overflow <= 1, `шире окна на ${state.overflow} px: ${state.wide.join(', ')}`)
        check(`${path}: тема ${theme} применена`, state.dark === (theme === 'dark'))
        if (screens && path === '/' && screenWidths.includes(width)) {
          await page.screenshot({ path: join(screens, `${site}-${width}-${theme}.png`) })
        }
        await context.close()
      }
    }
  }

  // ── Мобильное меню: то же, что шапка; Esc закрывает ───────────────────
  step(`${site}: мобильное меню (${MOBILE} px)`)
  {
    const { context, page } = await open(MOBILE, 'light')
    const toggle = page.locator('header button[aria-label*="меню" i], header button[aria-label*="menu" i]').first()
    if (check('кнопка меню', await toggle.count() > 0 && await toggle.isVisible())) {
      const bar = await page.evaluate(COLLECT)
      await toggle.click()
      // Не баннер cookie (он тоже role="dialog"): шторка меню — открытый слой с data-state.
      const dialog = page.locator('[role="dialog"][data-state="open"]').first()
      if (check('меню открывается', await dialog.waitFor({ state: 'visible', timeout: 5_000 }).then(() => true, () => false))) {
        await page.waitForTimeout(400)
        // Открытая шторка прячет остальную страницу (aria-hidden), поэтому шапку собираем до открытия.
        header([...bar, ...await page.evaluate(COLLECT)], false, `мобильная шапка и меню ${MOBILE}`)
        await page.keyboard.press('Escape')
        check('Esc закрывает меню', await dialog.waitFor({ state: 'hidden', timeout: 3_000 }).then(() => true, () => false))
      }
    }
    await context.close()
  }

  // ── Чат: открывается и закрывается на широком и узком экране ──────────
  if (chatMode !== 'off') {
    for (const width of [DESKTOP, MOBILE]) {
      step(`${site}: чат «Спросить AI» (${width} px)`)
      const { context, page } = await open(width, 'light')
      const ask = page.locator('header button[aria-label="Спросить AI"], header button:has-text("Спросить AI")').first()
      const present = await ask.count() > 0 && await ask.isVisible()
      if (chatMode === 'required' || present) {
        if (check('кнопка «Спросить AI» в шапке', present)) {
          await ask.click()
          // Поле чата сайта (не демо-чат в контенте главной) в пределах окна: свёрнутая колонка уезжает за край.
          const prompt = page.locator('textarea:not(main textarea):visible').first()
          const shown = want => page.waitForFunction(on => [...document.querySelectorAll('textarea')].some((t) => {
            const r = t.getBoundingClientRect()
            return !t.closest('main') && r.width > 0 && r.height > 0 && r.left < innerWidth && r.right > 0 && getComputedStyle(t).visibility !== 'hidden'
          }) === on, want, { timeout: want ? 10_000 : 3_000 }).then(() => true, () => false)
          if (check('чат открывается (поле вопроса видно)', await shown(true))) {
            const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
            check('открытый чат без горизонтального overflow', overflow <= 1, `${overflow} px`)
            if (screens && screenWidths.includes(width)) await page.screenshot({ path: join(screens, `${site}-${width}-chat.png`) })
            // Чат поверх страницы (шторка, role="dialog") закрывается Esc; чат-колонка рядом со страницей
            // (широкий экран) — кнопкой «Закрыть» в нём.
            const overlay = await prompt.evaluate(el => !!el.closest('[role="dialog"]'))
            if (overlay) {
              await page.waitForTimeout(500) // анимация открытия: Esc посреди неё шторка пропускает
              await page.keyboard.press('Escape')
              check('Esc закрывает чат-шторку', await shown(false))
            } else {
              const close = page.locator('button[aria-label="Закрыть"]:visible, button[aria-label="Close"]:visible').last()
              if (check('чат-колонка: кнопка «Закрыть»', await close.count() > 0)) {
                await close.click()
                check('чат-колонка закрывается', await shown(false))
              }
            }
          }
        }
      } else {
        console.log('  --   чата нет на сайте (--chat auto)')
      }
      await context.close()
    }
  }
} finally {
  await browser.close()
}

console.log()
if (failures.length) {
  console.log(`${site}: FAIL ${failures.length}`)
  process.exit(1)
}
console.log(`${site}: контракт выполнен`)
