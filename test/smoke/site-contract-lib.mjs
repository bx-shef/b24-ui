// Профили и чистая логика контракта сайтов семейства (bx-shef/b24-ui#193) — без браузера и сети, чтобы её держали
// тесты (test/utils/site-contract-profiles.spec.ts). Браузер и запросы — test/smoke/site-contract.mjs.
//
// Профиль — это то, чем сайты законно различаются. Требование, общее для всех, в профиль не выносится: оно в скрипте.
// Спецификация и таблица профилей — .github/contributing/site-contract.md; меняете профиль — правьте её в том же PR.

export const UI_VIBECODING = 'https://b24-ui.bx-shef.by/vibecoding/'
export const UI_MCP = 'https://b24-ui.bx-shef.by/mcp/'

/**
 * kind       — docs: документация (полный текст для агентов обязателен); catalog: каталог структурированных данных
 *              (агенту нужны данные и компактный индекс, а не полный текст — решение владельца 01.12.2026, #193).
 * canonical  — slash: путь со слешем на конце (UI); noslash: без слеша, главная без «/» (SDK); asis: как в адресе.
 * llms       — full: 'required' | 'optional' (нет — не FAIL, есть — должен быть исправен);
 *              maxIndex: предел llms.txt в байтах (компактный индекс), null — без предела;
 *              links: адреса, на которые llms.txt обязан ссылаться (общий AI/MCP, данные);
 *              ownLinks: все адреса своего сайта из llms.txt открываются (без шаблонов вида <имя>).
 * raw        — Markdown страницы: path и required (необязательный, но если есть — 200 и не HTML).
 * search     — header: поиск в шапке; page: основное поле поиска на странице вместо шапки (каталог).
 * mobileMenu — drawer: кнопка меню и шторка; compact: шторка или компактная шапка, где на узком экране видно всё нужное.
 * catalog    — проверки данных каталога (null у документации).
 */
export const PROFILES = {
  ui: {
    kind: 'docs',
    canonical: 'slash',
    chat: 'required',
    pages: ['/', '/docs/getting-started/', '/docs/components/dashboard-sidebar/'],
    llms: { full: 'required', maxIndex: null, links: [], ownLinks: false },
    raw: { path: '/raw/docs/getting-started.md', required: true },
    search: 'header',
    mobileMenu: 'drawer',
    catalog: null
  },
  sdk: {
    kind: 'docs',
    canonical: 'noslash',
    chat: 'auto',
    pages: ['/', '/docs/actions/batch'],
    llms: { full: 'required', maxIndex: null, links: [], ownLinks: false },
    raw: { path: '/raw/index.md', required: true },
    search: 'header',
    mobileMenu: 'drawer',
    catalog: null
  },
  icons: {
    kind: 'catalog',
    canonical: 'asis',
    chat: 'auto',
    pages: ['/', '/icons/', '/icons/common-service-viber', '/ai'],
    llms: { full: 'optional', maxIndex: 16 * 1024, links: [UI_MCP, UI_VIBECODING, '/data/icons.json', '/data/search.json'], ownLinks: true },
    raw: { path: '/raw/ai.md', required: false },
    search: 'page',
    mobileMenu: 'compact',
    catalog: {
      prefix: 'bx24',
      icons: '/data/icons.json',
      search: '/data/search.json',
      info: '/data/info.json',
      index: '/icons/',
      page: name => `/icons/${name}`,
      svg: name => `/svg/${name}.svg`,
      npm: '@bxshefby/icons-json',
      mcp: { url: UI_MCP, tool: 'b24-ui-search-icons' },
      // Поиск по-русски: находит иконку по ключевому слову, а бессмыслица — ничего.
      query: 'корзина',
      nonsense: 'zzqxjvw',
      result: '[data-card][data-name]',
      resultName: 'data-name'
    }
  }
}

export function canonicalFor(profile, origin, path) {
  if (profile.canonical === 'slash') return origin + (path.endsWith('/') ? path : `${path}/`)
  if (profile.canonical === 'noslash') return origin + (path === '/' ? '' : path.replace(/\/+$/, ''))
  return origin + path
}

/**
 * Необязательный адрес: нет (404/410) — пропуск, не FAIL; есть — проверяется как обязательный.
 * Любой другой ответ (5xx, редирект, обрыв) — FAIL: адрес есть, но сломан.
 * @returns {{ ok: boolean, skipped: boolean, detail: string }} ok — проверка пройдена, skipped — адреса нет и он необязателен
 */
export function addressVerdict(required, res, valid) {
  const absent = res.status === 404 || res.status === 410
  if (!required && absent) return { ok: true, skipped: true, detail: `${res.status} — адреса нет, у профиля необязателен` }
  const ok = res.status === 200 && valid
  return { ok, skipped: false, detail: `${res.status} ${res.type ?? ''}`.trim() }
}

export const isMarkdown = res => res.status === 200 && !/text\/html/.test(res.type ?? '') && (res.text ?? '').trim().length > 0 && !/^\s*<(?:!doctype|html)/i.test(res.text)

/** Абсолютные и корневые адреса своего сайта из Markdown, без шаблонов (`<имя>`) — их можно открыть. */
export function ownLinks(text, origin) {
  const found = new Set()
  for (const m of text.matchAll(/https?:\/\/[^\s)`'"<>\]]+/g)) {
    if (text[m.index + m[0].length] === '<') continue // шаблон: …/icons/<имя>
    const url = m[0].replace(/[.,;:]+$/, '')
    if (url.startsWith(`${origin}/`) || url === origin) found.add(url)
  }
  return [...found]
}

/** Проверки llms.txt по профилю: индекс в Markdown, компактность и обязательные ссылки. */
export function llmsChecks(profile, res, origin) {
  const out = [{ name: 'llms.txt — 200, Markdown-индекс', ok: res.status === 200 && /^#\s/m.test(res.text), detail: `${res.status}` }]
  const { maxIndex, links } = profile.llms
  if (maxIndex) {
    const size = Buffer.byteLength(res.text ?? '')
    out.push({ name: `llms.txt компактный (до ${Math.round(maxIndex / 1024)} КБ)`, ok: size > 0 && size <= maxIndex, detail: `${size} байт` })
  }
  for (const link of links) {
    const want = link.startsWith('/') ? origin + link : link
    const has = (res.text ?? '').includes(want) || (res.text ?? '').includes(want.replace(/\/$/, ''))
    out.push({ name: `llms.txt ссылается на ${want}`, ok: has, detail: 'ссылки нет' })
  }
  return out
}

const isNum = v => typeof v === 'number' && Number.isFinite(v) && v > 0
const SEMVER = /^\d+\.\d+\.\d+(?:-[\w.]+)?$/

/** Схема коллекции Iconify JSON: prefix, icons с body, размеры, алиасы ведут на существующие иконки. */
export function iconifyErrors(json, prefix) {
  const errors = []
  if (!json || typeof json !== 'object') return ['не объект']
  if (json.prefix !== prefix) errors.push(`prefix «${json.prefix}», ждём «${prefix}»`)
  const icons = json.icons && typeof json.icons === 'object' ? Object.entries(json.icons) : []
  if (!icons.length) errors.push('icons пуст')
  const bad = icons.filter(([name, icon]) => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) || typeof icon?.body !== 'string' || !icon.body.trim()
    || !(isNum(icon.width ?? json.width ?? 16) && isNum(icon.height ?? json.height ?? 16)))
  if (bad.length) errors.push(`иконки без имени по правилу, body или размера: ${bad.slice(0, 3).map(([n]) => n).join(', ')} (${bad.length})`)
  const orphans = Object.entries(json.aliases ?? {}).filter(([, a]) => !json.icons?.[a?.parent] && !json.aliases?.[a?.parent])
  if (orphans.length) errors.push(`алиасы без иконки: ${orphans.slice(0, 3).map(([n]) => n).join(', ')} (${orphans.length})`)
  return errors
}

export const visibleIcons = json => Object.keys(json?.icons ?? {}).filter(n => !json.icons[n].hidden)

/** Схема поискового индекса: версия, группы с базой и вариантами из коллекции, ключевые слова — строки. */
export function searchErrors(json, collection) {
  const errors = []
  if (!json || typeof json !== 'object') return ['не объект']
  if (!SEMVER.test(String(json.version ?? ''))) errors.push(`version «${json.version}» — не X.Y.Z`)
  const groups = Array.isArray(json.groups) ? json.groups : []
  if (!groups.length) errors.push('groups пуст')
  const shape = groups.filter(g => typeof g?.base !== 'string' || !Array.isArray(g.variants) || !g.variants.length
    || g.variants.some(v => typeof v?.name !== 'string') || (g.keywords && (!Array.isArray(g.keywords) || g.keywords.some(k => typeof k !== 'string'))))
  if (shape.length) errors.push(`группы не по схеме: ${shape.slice(0, 3).map(g => g?.base).join(', ')} (${shape.length})`)
  if (collection?.icons) {
    const missing = groups.flatMap(g => (g.variants ?? []).map(v => v?.name)).filter(n => typeof n === 'string' && !collection.icons[n])
    if (missing.length) errors.push(`варианты, которых нет в коллекции: ${missing.slice(0, 3).join(', ')} (${missing.length})`)
  }
  return errors
}

/** Сведения о коллекции: prefix, версия, число видимых иконок совпадает с коллекцией. */
export function infoErrors(info, collection, prefix) {
  const errors = []
  if (!info || typeof info !== 'object') return ['не объект']
  if (info.prefix !== prefix) errors.push(`prefix «${info.prefix}»`)
  if (!SEMVER.test(String(info.version ?? ''))) errors.push(`version «${info.version}» — не X.Y.Z`)
  if (collection?.icons && info.total !== visibleIcons(collection).length) errors.push(`total ${info.total}, видимых иконок ${visibleIcons(collection).length}`)
  return errors
}

/** Имена групп и вариантов, которые обязан найти поиск по слову: совпадение в базе или ключевом слове. */
export function expectedFor(search, query) {
  const q = query.toLowerCase()
  const names = new Set()
  for (const g of search?.groups ?? []) {
    if (g.base?.toLowerCase().includes(q) || (g.keywords ?? []).some(k => k.toLowerCase().includes(q))) {
      for (const v of g.variants ?? []) names.add(v.name)
    }
  }
  return names
}

/**
 * Версия коллекции — одна везде: данные сайта (info, search), опубликованный пакет npm, MCP b24-ui, бейдж шапки,
 * llms.txt. Чего не удалось узнать (null) — FAIL: версию «не проверили» не путаем с «совпала».
 */
export function versionChecks({ info, search, npm, mcp, badge, llms }) {
  const site = info ?? null
  const out = [
    { name: `версия данных: info.json и search.json совпадают (${site})`, ok: !!site && site === search, detail: `info ${info}, search ${search}` },
    { name: `версия данных = опубликованная в npm (${npm})`, ok: !!site && site === npm, detail: `на сайте ${site}, в npm ${npm ?? 'не узнали'}` },
    { name: `версия данных = collectionVersion MCP b24-ui (${mcp})`, ok: !!site && site === mcp, detail: `на сайте ${site}, в MCP ${mcp ?? 'не узнали'}` },
    { name: `бейдж версии в шапке = версия данных`, ok: !!site && badge === `v${site}`, detail: `бейдж ${badge ?? 'нет'}` }
  ]
  const said = llms?.match(/\(верси[яи]\s+v?(\d+\.\d+\.\d[\w.-]*)\)/i)?.[1]
  if (said) out.push({ name: 'llms.txt называет ту же версию', ok: said === site, detail: `llms.txt ${said}` })
  return out
}

/** Факты статического HTML (что видят поисковик и агент без JS): canonical, h1, ссылки на страницы иконок. */
export function htmlFacts(html, origin, prefixPath = '/icons/') {
  const canonical = [...html.matchAll(/<link\s[^>]*rel=["']canonical["'][^>]*>/gi)].map(m => m[0].match(/\bhref=["']([^"']+)["']/i)?.[1]).filter(Boolean)
  const h1 = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map(m => m[1].replace(/<[^>]*>/g, ' ').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim())
  const esc = prefixPath.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
  const re = new RegExp(`href=["'](?:${origin.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')})?${esc}([a-z0-9]+(?:-[a-z0-9]+)*)["'#?]`, 'g')
  const links = new Set([...html.matchAll(re)].map(m => m[1]))
  return { canonical, h1, links, svg: /<svg\b/i.test(html) }
}

/** Адреса страниц иконок в sitemap. */
export function sitemapIconPages(locs, origin, prefixPath = '/icons/') {
  return locs.filter(l => l.startsWith(origin + prefixPath) && l.length > (origin + prefixPath).length)
}

/** Ответ MCP (tools/call) — JSON из первого текстового куска; поток SSE — последнее событие data. */
export function mcpPayload(body) {
  let text = String(body ?? '').trim()
  if (/^(?:event|data):/m.test(text)) text = [...text.matchAll(/^data:\s?(.*)$/gm)].map(m => m[1]).filter(Boolean).at(-1) ?? ''
  const rpc = JSON.parse(text)
  const chunk = rpc?.result?.content?.find(c => c.type === 'text')?.text
  return chunk ? JSON.parse(chunk) : null
}
