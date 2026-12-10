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
import {
  PROFILES, UI_VIBECODING, addressVerdict, canonicalFor as canonicalOf, expectedFor, htmlFacts, iconifyErrors, infoErrors,
  isMarkdown, llmsChecks, mcpPayload, ownLinks, searchErrors, sitemapIconPages, versionChecks, visibleIcons
} from './site-contract-lib.mjs'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_CORE ? resolve(process.env.PLAYWRIGHT_CORE) : 'playwright-core')

// ── Параметры ───────────────────────────────────────────────────────────────

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => {
  if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : 'true'])
  return acc
}, []))

const FAMILY = [
  { label: 'UI', host: 'b24-ui.bx-shef.by' },
  { label: 'JS SDK', host: 'b24-js-sdk.bx-shef.by' },
  { label: 'Icons', host: 'b24-icons.bx-shef.by' }
]

// Профили (что у сайтов законно разное) и чистая логика проверок — site-contract-lib.mjs, их держат тесты.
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

const canonicalFor = path => canonicalOf(profile, origin, path)
function report(checks) {
  for (const c of checks) check(c.name, c.ok, c.detail)
}
/** Необязательный адрес, которого нет, — строка «--», не ok и не FAIL: видно, что проверка была. */
function verdict(name, required, res, valid) {
  const v = addressVerdict(required, res, valid)
  if (v.skipped) console.log(`  --   ${name}: ${v.detail}`)
  else check(name, v.ok, v.detail)
}

// ── Служебные адреса: robots, sitemap, llms, raw ────────────────────────────

async function get(path, init) {
  try {
    const res = await fetch(/^https?:/.test(path) ? path : base + path, { redirect: 'manual', ...init })
    return { status: res.status, type: res.headers.get('content-type') ?? '', text: await res.text() }
  } catch (error) {
    return { status: 0, type: '', text: String(error) }
  }
}

let llmsText
let sitemapLocs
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
  llmsText = llms.status === 200 ? llms.text : ''
  report(llmsChecks(profile, llms, origin))
  const full = await get('/llms-full.txt')
  const fullRequired = profile.llms.full === 'required'
  verdict(`llms-full.txt — 200 и полнее индекса${fullRequired ? '' : ' (необязателен)'}`, fullRequired, full,
    !/text\/html/.test(full.type) && full.text.length > llmsText.length)

  const raw = await get(profile.raw.path)
  verdict(`${profile.raw.path} — 200, Markdown${profile.raw.required ? '' : ' (необязателен)'}`, profile.raw.required, raw, isMarkdown(raw))

  if (site === 'ui') {
    for (const suffix of ['', '.md']) {
      const missing = await get(`/raw/docs/site-contract-missing-page${suffix}`)
      check('Отсутствующая raw-страница возвращает Markdown и HTTP 404', missing.status === 404
      && missing.type.includes('text/markdown') && missing.text.includes('# Page Not Found')
      && missing.text.includes('/sitemap.md'), `${suffix || '(без расширения)'}: ${missing.status} ${missing.type}`)
    }
  }

  if (profile.llms.ownLinks) {
    const links = ownLinks(llmsText, origin)
    const broken = []
    for (const link of links) {
      let res = await get(link, { method: 'HEAD' })
      if (res.status === 405) res = await get(link)
      if (res.status !== 200) broken.push(`${link} → ${res.status}`)
    }
    check(`адреса своего сайта из llms.txt открываются (${links.length})`, links.length > 0 && broken.length === 0, broken.slice(0, 4).join(', ') || 'ссылок нет')
  }
  sitemapLocs = locs
}

// ── Каталог: данные, индекс, страницы иконок, версия ───────────────────────
// Только у профиля с catalog (Icons): агент берёт данные, а не полный текст, — значит, проверяем сами данные.

const cat = profile.catalog
const versions = {}
let searchIndex = null
async function json(path) {
  const res = await get(path)
  try {
    return { res, data: res.status === 200 ? JSON.parse(res.text) : null, error: res.status === 200 ? '' : `${res.status}` }
  } catch (error) {
    return { res, data: null, error: `не JSON: ${String(error).slice(0, 80)}` }
  }
}

if (cat) {
  step(`${site}: данные каталога`)
  const icons = await json(cat.icons)
  const iconErrors = icons.data ? iconifyErrors(icons.data, cat.prefix) : [icons.error]
  check(`${cat.icons} — Iconify JSON по схеме (prefix ${cat.prefix})`, iconErrors.length === 0 && /json/.test(icons.res.type), [`${icons.res.status} ${icons.res.type}`, ...iconErrors].join('; '))
  const visible = icons.data ? visibleIcons(icons.data) : []

  const search = await json(cat.search)
  searchIndex = search.data
  const sErrors = search.data ? searchErrors(search.data, icons.data) : [search.error]
  check(`${cat.search} — поисковый индекс по схеме`, sErrors.length === 0, sErrors.join('; '))

  const info = await json(cat.info)
  const iErrors = info.data ? infoErrors(info.data, icons.data, cat.prefix) : [info.error]
  check(`${cat.info} — сведения о коллекции (total = видимых иконок)`, iErrors.length === 0, iErrors.join('; '))
  versions.info = info.data?.version ?? null
  versions.search = search.data?.version ?? null

  const npm = await json(`https://registry.npmjs.org/${encodeURIComponent(cat.npm)}/latest`)
  versions.npm = npm.data?.version ?? null
  const mcp = await get(cat.mcp.url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'accept': 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: cat.mcp.tool, arguments: { query: cat.query } } })
  })
  // Не JSON-RPC — версию MCP не узнали: ниже это FAIL, а не «совпала».
  const found = (() => {
    try {
      return mcpPayload(mcp.text)
    } catch {
      return null
    }
  })()
  versions.mcp = found?.collectionVersion ?? null
  const expected = expectedFor(search.data, cat.query)
  const hit = (found?.icons ?? []).map(i => String(i.name).replace(/^i-bx24-/, ''))
  check(`MCP ${cat.mcp.tool} находит «${cat.query}» из этого каталога`, mcp.status === 200 && hit.some(n => expected.has(n)),
    `${mcp.status}, найдено: ${hit.slice(0, 3).join(', ') || 'ничего'}`)

  // Индекс /icons/ — статический HTML со ссылкой на каждую видимую иконку (поисковик и агент без JS).
  const index = await get(cat.index)
  const facts = htmlFacts(index.text, origin, cat.index)
  check(`${cat.index} — 200, HTML`, index.status === 200 && /text\/html/.test(index.type), `${index.status} ${index.type}`)
  const missing = visible.filter(n => !facts.links.has(n))
  check(`${cat.index} ссылается на каждую видимую иконку (${visible.length})`, visible.length > 0 && missing.length === 0,
    `ссылок ${facts.links.size}, нет: ${missing.slice(0, 3).join(', ')} (${missing.length})`)
  check(`${cat.index}: canonical ${canonicalFor(cat.index)} и один h1 в HTML`, facts.canonical.length === 1 && facts.canonical[0] === canonicalFor(cat.index) && facts.h1.length === 1,
    `canonical: ${facts.canonical.join(' ') || 'нет'}, h1: ${facts.h1.length}`)

  const pages = sitemapIconPages(sitemapLocs, origin, cat.index)
  const inMap = new Set(pages.map(l => l.slice((origin + cat.index).length)))
  const notInMap = visible.filter(n => !inMap.has(n))
  check('sitemap.xml: страница каждой видимой иконки', visible.length > 0 && notInMap.length === 0, `в sitemap ${inMap.size}, нет: ${notInMap.slice(0, 3).join(', ')} (${notInMap.length})`)
  check(`sitemap.xml: индекс ${canonicalFor(cat.index)}`, sitemapLocs.includes(canonicalFor(cat.index)))

  // Страницы иконок: образцы коллекции (info.samples) и первая найденная по слову — HTML, canonical, h1, SVG и файл.
  const samples = [...new Set([...(info.data?.samples ?? []), [...expected][0]].filter(n => n && visible.includes(n)))].slice(0, 4)
  check('есть образцы иконок для проверки страниц', samples.length > 0)
  for (const name of samples) {
    const page = await get(cat.page(name))
    const f = htmlFacts(page.text, origin, cat.index)
    const svg = await get(cat.svg(name))
    check(`${cat.page(name)} — 200, canonical, h1 с именем, SVG; ${cat.svg(name)} — image/svg+xml`,
      page.status === 200 && f.canonical.length === 1 && f.canonical[0] === canonicalFor(cat.page(name)) && f.h1.length === 1 && f.h1[0].includes(name) && f.svg
      && svg.status === 200 && /image\/svg\+xml/.test(svg.type) && /^\s*<svg\b/.test(svg.text),
      `страница ${page.status}, canonical ${f.canonical.join(' ') || 'нет'}, h1 «${f.h1.join(' / ')}», svg на странице ${f.svg}; файл ${svg.status} ${svg.type}`)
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

/** Видимое поле поиска на самой странице (вне шапки) — у профиля search: page оно заменяет поиск в шапке. */
const PAGE_SEARCH = () => [...document.querySelectorAll('input,[role="searchbox"],[role="combobox"]')].some((el) => {
  if (el.closest('header') || el.closest('[hidden],[aria-hidden="true"],[inert]')) return false
  const r = el.getBoundingClientRect()
  const name = `${el.getAttribute('aria-label') ?? ''} ${el.getAttribute('placeholder') ?? ''} ${el.type === 'search' ? 'search' : ''}`
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' && /поиск|search/i.test(name)
})

let headerBadge = null
function header(items, desktop, label, pageSearch = false) {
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
  const badge = items.find(i => /^v\d+\.\d+\.\d+/.test(i.name))
  if (desktop && badge) headerBadge = badge.name.match(/^v\d+\.\d+\.\d[\w.-]*/)[0]
  check(`${p} бейдж версии vX.Y.Z`, !!badge)
  const inHeader = items.some(i => /поиск|search/i.test(i.name) && i.tag !== 'a')
  if (profile.search === 'page') check(`${p} поиск — в шапке или основное поле на странице`, inHeader || pageSearch)
  else check(`${p} поиск`, inHeader)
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
      header(await page.evaluate(COLLECT), true, `шапка ${DESKTOP}`, await page.evaluate(PAGE_SEARCH))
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

  // ── Каталог: поиск на странице находит иконку, версия одна везде ──────
  if (cat) {
    step(`${site}: поиск в каталоге (${DESKTOP})`)
    const expected = expectedFor(searchIndex, cat.query)
    check(`в индексе есть иконки по слову «${cat.query}»`, expected.size > 0)
    const { context, page } = await open(DESKTOP, 'light')
    const input = page.locator('main input[aria-label*="оиск" i], main input[type="search"], main input[aria-label*="search" i]').first()
    if (check('поле поиска на странице', await input.count() > 0 && await input.isVisible())) {
      const names = () => page.evaluate(([sel, attr]) => [...document.querySelectorAll(sel)].filter(el => el.getClientRects().length).map(el => el.getAttribute(attr)), [cat.result, cat.resultName])
      await page.waitForFunction(sel => document.querySelectorAll(sel).length > 0, cat.result, { timeout: 15_000 }).catch(() => {})
      const before = (await names()).length
      await input.fill(cat.query)
      await page.waitForFunction(([sel, n]) => document.querySelectorAll(sel).length !== n, [cat.result, before], { timeout: 5_000 }).catch(() => {})
      await page.waitForTimeout(300)
      const got = await names()
      const wrong = got.filter(n => !expected.has(n))
      check(`поиск «${cat.query}» находит иконки и только подходящие (${got.length} из ${before} карточек)`, got.length > 0 && got.length < before && wrong.length === 0,
        `карточек до ${before}, после ${got.length}; не по слову: ${wrong.slice(0, 3).join(', ')}`)
      await input.fill(cat.nonsense)
      await page.waitForTimeout(500)
      const none = await names()
      check(`поиск «${cat.nonsense}» ничего не находит`, none.length === 0, `карточек ${none.length}`)
    }
    await context.close()

    step(`${site}: версия коллекции`)
    report(versionChecks({ ...versions, badge: headerBadge, llms: llmsText }))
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
    const hasToggle = await toggle.count() > 0 && await toggle.isVisible()
    const pageSearch = await page.evaluate(PAGE_SEARCH)
    if (!hasToggle && profile.mobileMenu === 'compact') {
      // Компактный эквивалент: шторки нет, но всё, что требуется от меню, видно в шапке узкого экрана.
      console.log('  --   кнопки меню нет — компактная шапка (mobileMenu: compact), проверяем её')
      header(await page.evaluate(COLLECT), false, `компактная шапка ${MOBILE}`, pageSearch)
    } else if (check('кнопка меню', hasToggle)) {
      const bar = await page.evaluate(COLLECT)
      await toggle.click()
      // Не баннер cookie (он тоже role="dialog"): шторка меню — открытый слой с data-state.
      const dialog = page.locator('[role="dialog"][data-state="open"]').first()
      if (check('меню открывается', await dialog.waitFor({ state: 'visible', timeout: 5_000 }).then(() => true, () => false))) {
        await page.waitForTimeout(400)
        // Открытая шторка прячет остальную страницу (aria-hidden), поэтому шапку собираем до открытия.
        const links = await dialog.evaluate(d => [...d.querySelectorAll('a[href]')].filter(a => a.getClientRects().length).length)
        check('в открытом меню есть ссылки', links > 0, `видимых ссылок: ${links}`)
        header([...bar, ...await page.evaluate(COLLECT)], false, `мобильная шапка и меню ${MOBILE}`, pageSearch)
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
