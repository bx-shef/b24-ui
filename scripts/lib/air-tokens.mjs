/**
 * Сверка air-токенов с живым Битрикс24 (#228).
 *
 * Портал отдаёт один файл `ui/design-tokens/air/dist/air-design-tokens.css`,
 * у нас те же токены разложены по файлам `src/runtime/air-design-tokens/`.
 * Здесь — только чистые функции: разбор CSS, сопоставление контекстов портала
 * с нашими файлами и сравнение. Чтение файлов и сеть — в
 * `scripts/air-tokens-diff.mjs`, чтобы спека могла звать это без побочных
 * эффектов.
 *
 * Контексты портала и наши файлы:
 *
 * | портал                                   | у нас                                   |
 * |------------------------------------------|-----------------------------------------|
 * | `:root, .--ui-context-content-light`     | `003_b24_context_light.css`             |
 * | `.--ui-context-content-dark`             | `004_b24_context_dark.css`              |
 * | `.--ui-context-edge-light`               | `005_b24_context_edge-light.css`        |
 * | `.--ui-context-edge-dark`                | `006_b24_context_edge-dark.css`         |
 * | `:root` (размеры, шрифты, тени)          | `001_b24_global.css`, `007_b24_global.css` |
 * | `.--ui-hoverable*`, `.--ui-reset-bg-blur` | `009_b24_tools.css`, по селектору       |
 *
 * Файлы 013–026 (мобильное приложение и десктоп) — переопределения платформ,
 * у портала их в этом файле нет; сверке они не подлежат.
 */

/** Контекст → наш файл, куда переносить новые токены. */
export const CONTEXT_FILES = {
  'light': '003_b24_context_light.css',
  'dark': '004_b24_context_dark.css',
  'edge-light': '005_b24_context_edge-light.css',
  'edge-dark': '006_b24_context_edge-dark.css',
  'global': '001_b24_global.css'
}

/** Наши файлы, которые читаются в общий (`:root`) контекст. */
export const GLOBAL_FILES = ['001_b24_global.css', '007_b24_global.css']

/** Наш файл инструментов (`.--ui-hoverable*`). */
export const TOOLS_FILE = '009_b24_tools.css'

const COLOR_CONTEXTS = ['light', 'dark', 'edge-light', 'edge-dark']

/**
 * Расхождения, которые bitrix24/b24ui держит намеренно: в наших файлах над
 * ними стоит `/* fix … *\/` или закомментированное значение портала. Сверка
 * их показывает отдельно («оставлено намеренно»), `--write` не трогает,
 * `--check` не краснеет. Снять отсюда — решение владельца.
 *
 * Ключ — `<контекст>:<имя>`.
 */
export const INTENTIONAL = new Map([
  ['light:--ui-design-filled-copilot-stroke-weight', 'обводка кнопки Copilot видна (у портала 0px)'],
  ['dark:--ui-design-filled-copilot-stroke-weight', 'обводка кнопки Copilot видна (у портала 0px)'],
  ['light:--ui-color-design-outline-warning-content-divider', 'у портала зелёный #D0FFE9 в предупреждении — у нас оранжевый'],
  ['edge-light:--ui-color-design-outline-na-stroke', 'обводка неактивного outline прозрачная (у портала #00000014)'],
  ['edge-light:--ui-design-outline-na-stroke-weight', 'толщина обводки неактивного outline (у портала 0px)'],
  ['edge-dark:--ui-color-design-outline-na-stroke', 'обводка неактивного outline прозрачная (у портала #FFFFFF24)'],
  ['edge-dark:--ui-design-outline-na-stroke-weight', 'толщина обводки неактивного outline (у портала 0px)']
])

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '')
}

function normalizeSelector(selector) {
  return selector
    .split(',')
    .map(part => part.trim().replace(/\s+/g, ' '))
    .filter(Boolean)
    .join(', ')
}

/** Разбивает тело правила на объявления, не ломаясь на `;` внутри скобок. */
function splitDeclarations(body) {
  const out = []
  let depth = 0
  let quote = null
  let start = 0
  for (let i = 0; i < body.length; i++) {
    const ch = body[i]
    if (quote) {
      if (ch === quote && body[i - 1] !== '\\') quote = null
      continue
    }
    if (ch === '"' || ch === '\'') quote = ch
    else if (ch === '(') depth++
    else if (ch === ')') depth--
    else if (ch === ';' && depth === 0) {
      out.push(body.slice(start, i))
      start = i + 1
    }
  }
  out.push(body.slice(start))
  return out.map(s => s.trim()).filter(Boolean)
}

/**
 * Разбирает CSS в список правил `{ selector, decls: Map }`. Обёртки
 * `@layer`/`@media` раскрываются: важны только селектор и объявления.
 * Работает и на сжатом CSS (всё в одну строку).
 *
 * @param {string} css
 * @returns {{ selector: string, decls: Map<string, string> }[]} правила по порядку в файле
 */
export function parseRules(css) {
  const src = stripComments(css)
  const rules = []
  const walk = (text) => {
    let i = 0
    while (i < text.length) {
      const open = text.indexOf('{', i)
      if (open === -1) break
      const prelude = text.slice(i, open).trim()
      // ищем парную скобку
      let depth = 1
      let j = open + 1
      for (; j < text.length && depth > 0; j++) {
        if (text[j] === '{') depth++
        else if (text[j] === '}') depth--
      }
      const body = text.slice(open + 1, j - 1)
      if (prelude.startsWith('@')) {
        walk(body)
      } else if (body.includes('{')) {
        // вложенные правила (CSS nesting) нам не встречались — разбираем как обёртку
        walk(body)
      } else {
        const decls = new Map()
        for (const decl of splitDeclarations(body)) {
          const colon = decl.indexOf(':')
          if (colon === -1) continue
          const name = decl.slice(0, colon).trim()
          if (!name.startsWith('--')) continue
          decls.set(name, decl.slice(colon + 1).trim())
        }
        rules.push({ selector: normalizeSelector(prelude), decls })
      }
      i = j
    }
  }
  walk(src)
  return rules
}

/**
 * Значение для сравнения: регистр, краткий hex, пробелы.
 * `#FFF` и `#ffffff`, `color-mix(in srgb,a 1%,b)` и `color-mix(in srgb, a 1%, b)` — одно и то же.
 */
export function normalizeValue(value) {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\s*,\s*/g, ', ')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/#([0-9a-f]{3,8})\b/gi, (_, hex) => {
      let h = hex.toLowerCase()
      if (h.length === 3 || h.length === 4) h = [...h].map(c => c + c).join('')
      return '#' + h
    })
    // `0` и `0px` — одно и то же
    .replace(/(^|[\s(,])0(?:px|em|rem)?(?=$|[\s),])/g, '$10px')
}

function merge(target, decls) {
  for (const [k, v] of decls) target.set(k, v)
  return target
}

/**
 * Контексты портала: `light`, `dark`, `edge-light`, `edge-dark`, `global`,
 * и `tools` — правила по селектору.
 *
 * @param {string} css
 */
export function portalContexts(css) {
  const ctx = { 'light': new Map(), 'dark': new Map(), 'edge-light': new Map(), 'edge-dark': new Map(), 'global': new Map(), 'tools': new Map(), 'unknown': new Map() }
  for (const { selector, decls } of parseRules(css)) {
    const parts = selector.split(', ')
    if (parts.includes('.--ui-context-content-light')) merge(ctx.light, decls)
    else if (parts.includes('.--ui-context-content-dark')) merge(ctx.dark, decls)
    else if (parts.includes('.--ui-context-edge-light')) merge(ctx['edge-light'], decls)
    else if (parts.includes('.--ui-context-edge-dark')) merge(ctx['edge-dark'], decls)
    else if (selector === ':root') merge(ctx.global, decls)
    else if (parts.every(p => p.startsWith('.--ui-'))) {
      ctx.tools.set(selector, merge(ctx.tools.get(selector) ?? new Map(), decls))
    } else {
      ctx.unknown.set(selector, merge(ctx.unknown.get(selector) ?? new Map(), decls))
    }
  }
  return ctx
}

/**
 * Наши контексты из файлов `src/runtime/air-design-tokens`.
 *
 * В файле контекста объявления всех правил без `--inner` сливаются по порядку:
 * `--inner` — фон вложенного слоя, у портала такого нет.
 *
 * @param {Record<string, string>} files имя файла → содержимое
 */
export function ourContexts(files) {
  const ctx = { 'light': new Map(), 'dark': new Map(), 'edge-light': new Map(), 'edge-dark': new Map(), 'global': new Map(), 'tools': new Map() }
  for (const name of COLOR_CONTEXTS) {
    const css = files[CONTEXT_FILES[name]]
    if (css === undefined) continue
    for (const { selector, decls } of parseRules(css)) {
      if (selector.includes('--inner')) continue
      merge(ctx[name], decls)
    }
  }
  for (const file of GLOBAL_FILES) {
    const css = files[file]
    if (css === undefined) continue
    for (const { selector, decls } of parseRules(css)) {
      if (selector.split(', ').includes(':root')) merge(ctx.global, decls)
    }
  }
  if (files[TOOLS_FILE] !== undefined) {
    for (const { selector, decls } of parseRules(files[TOOLS_FILE])) {
      ctx.tools.set(selector, merge(ctx.tools.get(selector) ?? new Map(), decls))
    }
  }
  return ctx
}

/**
 * Значение с подставленными `var(--x)` из контекста, затем из общего.
 * Так `var(--ui-color-base-white-fixed)` у нас и `#FFFFFF` у портала
 * считаются одним значением.
 */
export function resolveValue(value, ...scopes) {
  let out = value
  for (let guard = 0; guard < 20 && out.includes('var(--'); guard++) {
    const next = out.replace(/var\((--[\w-]+)(?:,([^()]*))?\)/g, (whole, name, fallback) => {
      for (const scope of scopes) {
        if (scope.has(name)) return scope.get(name)
      }
      return fallback !== undefined ? fallback.trim() : whole
    })
    if (next === out) break
    out = next
  }
  return normalizeValue(out)
}

function diffMaps(portal, ours, scopesPortal, scopesOurs) {
  const added = []
  const changed = []
  const missing = []
  for (const [name, value] of portal) {
    if (!ours.has(name)) {
      added.push({ name, portal: value })
      continue
    }
    const a = resolveValue(value, ...scopesPortal)
    const b = resolveValue(ours.get(name), ...scopesOurs)
    if (a !== b) {
      // `derived` — запись та же, разошлось то, на что она ссылается: правится вместе с ним
      const derived = normalizeValue(value) === normalizeValue(ours.get(name))
      changed.push({ name, portal: value, ours: ours.get(name), portalResolved: a, oursResolved: b, derived })
    }
  }
  for (const [name, value] of ours) {
    if (!portal.has(name)) missing.push({ name, ours: value })
  }
  return { added, changed, missing }
}

/**
 * Сравнение по контекстам.
 *
 * - `added` — у портала есть, у нас нет (переносить);
 * - `changed` — есть у обоих, значение после подстановки `var()` разное;
 * - `missing` — у нас есть, у портала нет (старые палитры; не удаляем — совместимость).
 *
 * @param {string} portalCss
 * @param {Record<string, string>} ourFiles
 * @param {{ only?: (name: string) => boolean }} [options] `only` — сверять только эти имена
 */
export function diffTokens(portalCss, ourFiles, options = {}) {
  // `--air-*` и `--b24ui-*` — наши собственные, у портала их нет и быть не должно
  const only = options.only ?? (name => name.startsWith('--ui-'))
  const filter = map => new Map([...map].filter(([k]) => only(k)))
  const portal = portalContexts(portalCss)
  const ours = ourContexts(ourFiles)
  const result = {}
  for (const name of [...COLOR_CONTEXTS, 'global']) {
    const scopesO = name === 'global' ? [ours.global] : [ours[name], ours.global]
    // ссылки, которых нет во входе (выборка, а не весь файл), берём у нас
    const scopesP = [...(name === 'global' ? [portal.global] : [portal[name], portal.global]), ...scopesO]
    const d = diffMaps(filter(portal[name]), filter(ours[name]), scopesP, scopesO)
    d.kept = d.changed.filter(e => INTENTIONAL.has(`${name}:${e.name}`)).map(e => ({ ...e, reason: INTENTIONAL.get(`${name}:${e.name}`) }))
    d.changed = d.changed.filter(e => !INTENTIONAL.has(`${name}:${e.name}`))
    result[name] = d
  }
  // Общие токены у нас лежат в `:root` и дублируют контекстные (`--ui-color-base-*`):
  // пропавшими считаем только те, которых у портала нет ни в одном контексте.
  const anywhere = new Set(COLOR_CONTEXTS.flatMap(n => [...portal[n].keys()]))
  result.global.missing = result.global.missing.filter(e => !anywhere.has(e.name))
  const tools = { added: [], changed: [], missing: [], kept: [] }
  for (const [selector, decls] of portal.tools) {
    const mine = ours.tools.get(selector)
    if (!mine) {
      for (const [n, v] of filter(decls)) tools.added.push({ name: n, portal: v, selector })
      continue
    }
    const d = diffMaps(filter(decls), filter(mine), [decls, portal.global, mine, ours.global], [mine, ours.global])
    for (const key of ['added', 'changed', 'missing']) {
      tools[key].push(...d[key].map(e => ({ ...e, selector })))
    }
  }
  result.tools = tools
  result.unknownSelectors = [...portal.unknown.keys()]
  return result
}

/** Есть ли что переносить или выравнивать (пропавшие у портала — не повод). */
export function hasDrift(result) {
  return Object.entries(result)
    .filter(([k]) => k !== 'unknownSelectors')
    .some(([, d]) => d.added.length > 0 || d.changed.length > 0)
}

/** Отчёт текстом для консоли и описания PR. */
export function formatReport(result, { showMissing = false } = {}) {
  const lines = []
  for (const [ctx, d] of Object.entries(result)) {
    if (ctx === 'unknownSelectors') continue
    lines.push(`## ${ctx}: новых ${d.added.length}, изменённых ${d.changed.length}, пропавших у портала ${d.missing.length}`)
    for (const e of d.added) lines.push(`+ ${e.selector ? e.selector + ' ' : ''}${e.name}: ${e.portal}`)
    for (const e of d.kept ?? []) lines.push(`= ${e.name}: ${e.ours} (у портала ${e.portal}) — оставлено намеренно: ${e.reason}`)
    for (const e of d.changed) {
      const tail = e.derived ? `  (следом за ссылкой: ${e.oursResolved} → ${e.portalResolved})` : ''
      lines.push(`${e.derived ? '≈' : '~'} ${e.selector ? e.selector + ' ' : ''}${e.name}: ${e.ours} → ${e.portal}${tail}`)
    }
    if (showMissing) for (const e of d.missing) lines.push(`- ${e.selector ? e.selector + ' ' : ''}${e.name}: ${e.ours}`)
  }
  if (result.unknownSelectors?.length) {
    lines.push(`## селекторы портала без пары у нас: ${result.unknownSelectors.join(' | ')}`)
  }
  return lines.join('\n')
}

/** Значение для записи в наш файл: hex строчными, как во всех наших файлах. */
function ourStyle(value) {
  return value.replace(/#[0-9a-f]{3,8}\b/gi, h => h.toLowerCase())
}

/** Селектор правила, внутри которого стоит позиция `index`. */
function selectorAt(css, index) {
  const open = css.lastIndexOf('{', index)
  if (open === -1) return ''
  const before = css.slice(0, open)
  const start = Math.max(before.lastIndexOf('{'), before.lastIndexOf('}'), before.lastIndexOf('*/'))
  return normalizeSelector(before.slice(start + 1))
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Меняет значение токена во всех правилах файла, кроме `--inner` (и кроме чужих селекторов, если задан `selector`). */
function replaceValue(css, name, value, selector) {
  const re = new RegExp(`(^|[\\s;{])(${escapeRe(name)})(\\s*:\\s*)([^;}]*?)(\\s*)(?=[;}])`, 'g')
  return css.replace(re, (whole, lead, n, colon, _old, trail, offset) => {
    const sel = selectorAt(css, offset)
    if (sel.includes('--inner')) return whole
    if (selector && sel !== selector) return whole
    return `${lead}${n}${colon}${ourStyle(value)}${trail}`
  })
}

/** Дописывает объявления в конец последнего правила с подходящим селектором. */
function appendDecls(css, decls, pick) {
  if (decls.length === 0) return css
  // закрывающие скобки правил (не обёрток @layer): стек открытых блоков
  let target = -1
  const rules = []
  const stack = []
  let start = 0
  for (let i = 0; i < css.length; i++) {
    if (css.startsWith('/*', i)) {
      i = css.indexOf('*/', i + 2) + 1
      start = i + 1
      continue
    }
    if (css[i] === '{') {
      stack.push(normalizeSelector(css.slice(start, i)))
      start = i + 1
    } else if (css[i] === '}') {
      const sel = stack.pop()
      if (!sel.startsWith('@')) rules.push({ close: i, sel })
      start = i + 1
    }
  }
  for (const r of rules) if (pick(r.sel)) target = r.close
  if (target === -1) throw new Error('нет правила, куда дописать токены')
  const head = css.slice(0, target).replace(/\s*$/, '')
  const indent = (head.match(/\n([ \t]*)--[^\n]*$/) ?? [null, '    '])[1]
  const closeIndent = (css.slice(0, target).match(/\n([ \t]*)$/) ?? [null, '  '])[1]
  const sep = head.endsWith(';') || head.endsWith('{') ? '' : ';'
  const body = decls.map(([n, v]) => `${indent}${n}: ${ourStyle(v)}`).join(';\n')
  return `${head}${sep}\n\n${indent}/* air-design-tokens портала Битрикс24 (#228) */\n${body}\n${closeIndent}${css.slice(target)}`
}

/**
 * Переносит расхождения в наши файлы: новые токены дописываются в конец
 * основного правила контекста, значения изменённых выравниваются по порталу.
 * Пропавшие у портала не трогаем: старые имена держат совместимость.
 *
 * @param {ReturnType<typeof diffTokens>} result
 * @param {Record<string, string>} files имя файла → содержимое
 * @returns {Record<string, string>} изменённые файлы
 */
export function applyDiff(result, files) {
  const out = {}
  const get = f => out[f] ?? files[f]
  for (const ctx of [...COLOR_CONTEXTS, 'global']) {
    const file = CONTEXT_FILES[ctx]
    let css = get(file)
    for (const e of result[ctx].changed) {
      if (e.derived) continue
      css = replaceValue(css, e.name, e.portal)
    }
    const pick = ctx === 'global'
      ? sel => sel.split(', ').includes(':root')
      : sel => !sel.includes('--inner') && sel.split(', ').includes(ctx === 'light' ? '.light' : `.${ctx}`)
    css = appendDecls(css, result[ctx].added.map(e => [e.name, e.portal]), pick)
    if (css !== files[file]) out[file] = css
  }
  let tools = get(TOOLS_FILE)
  for (const e of result.tools.changed) {
    if (!e.derived) tools = replaceValue(tools, e.name, e.portal, e.selector)
  }
  const bySelector = new Map()
  for (const e of result.tools.added) {
    bySelector.set(e.selector, [...(bySelector.get(e.selector) ?? []), [e.name, e.portal]])
  }
  for (const [selector, decls] of bySelector) tools = appendDecls(tools, decls, sel => sel === selector)
  if (tools !== files[TOOLS_FILE]) out[TOOLS_FILE] = tools
  return out
}
