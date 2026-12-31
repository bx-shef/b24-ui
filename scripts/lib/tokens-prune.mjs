/**
 * Сокращённый набор air-токенов для опции модуля `tokens: 'components'` (#261).
 *
 * Только чистые функции: разбор CSS в дерево, поиск токенов, которые читают
 * компоненты и темы, их транзитивных зависимостей и обрезка файлов токенов.
 * Чтение и запись файлов — в `scripts/air-tokens-components.mjs`, сверка с
 * закоммиченным результатом — `test/utils/air-tokens-components.spec.ts`.
 *
 * Что считается токеном: объявление custom property в файлах
 * `src/runtime/air-design-tokens/0*.css` (глобальные, контексты light/dark/edge,
 * мобильное приложение, десктоп). Их и только их обрезка может выбросить.
 *
 * Корни — токены, имя которых встречается где-нибудь ещё в `src/`: в компонентах,
 * темах (`src/runtime/theme/**`), `src/runtime/**` (css, ts, vue), маппингах Tailwind
 * (`air-design-tokens/tw-style/*`), стилях `air-design-tokens/components/*`,
 * шаблоне `#build/b24ui.css` (`src/templates.ts`) — плюс значения обычных (не
 * custom) свойств в самих файлах токенов. Ищется имя целиком, а не только
 * `var(--x)`: `bg-(--x)`, `text-(length:--x)`, `[--y:var(--x)]` — тоже чтение.
 *
 * Дальше — замыкание: токен оставлен, значит оставлены все токены, которые
 * упоминаются в значении любого его объявления (в любом контексте).
 */

/**
 * @typedef {{ type: 'decl', prop: string, value: string }} Decl
 * @typedef {{ type: 'stmt', text: string }} Stmt
 * @typedef {{ type: 'block', prelude: string, children: Node[] }} Block
 * @typedef {Decl | Stmt | Block} Node
 */

const NAME_RE = /--[\w-]+/g

/**
 * Разбирает CSS в дерево блоков, объявлений и операторов (`@import …;`).
 * Комментарии выбрасываются. Учитывает строки и скобки: `;` и `{` внутри
 * `var(…)`/`url("…")` не режут объявление.
 *
 * @param {string} css
 * @returns {Node[]} узлы верхнего уровня
 */
export function parseCss(css) {
  let i = 0
  const n = css.length

  /** @returns {Node[]} узлы до закрывающей `}` */
  function body() {
    /** @type {Node[]} */
    const out = []
    let buf = ''
    let depth = 0
    let quote = null
    const flush = () => {
      const text = buf.trim()
      buf = ''
      if (!text) return
      const colon = text.indexOf(':')
      if (text.startsWith('@') || colon === -1) {
        out.push({ type: 'stmt', text })
      } else {
        out.push({ type: 'decl', prop: text.slice(0, colon).trim(), value: text.slice(colon + 1).trim() })
      }
    }
    while (i < n) {
      const ch = css[i]
      if (quote) {
        buf += ch
        if (ch === '\\') {
          buf += css[i + 1] ?? ''
          i += 2
          continue
        }
        if (ch === quote) quote = null
        i++
        continue
      }
      if (ch === '/' && css[i + 1] === '*') {
        const end = css.indexOf('*/', i + 2)
        i = end === -1 ? n : end + 2
        continue
      }
      if (ch === '"' || ch === '\'') {
        quote = ch
      } else if (ch === '(') {
        depth++
      } else if (ch === ')') {
        depth--
      } else if (depth === 0 && ch === ';') {
        flush()
        i++
        continue
      } else if (depth === 0 && ch === '{') {
        const prelude = buf.trim().replace(/\s+/g, ' ')
        buf = ''
        i++
        out.push({ type: 'block', prelude, children: body() })
        continue
      } else if (depth === 0 && ch === '}') {
        flush()
        i++
        return out
      }
      buf += ch
      i++
    }
    flush()
    return out
  }

  return body()
}

/**
 * Обходит дерево и зовёт `fn` для каждого объявления.
 *
 * @param {Node[]} nodes
 * @param {(decl: Decl) => void} fn
 */
export function walkDecls(nodes, fn) {
  for (const node of nodes) {
    if (node.type === 'decl') fn(node)
    else if (node.type === 'block') walkDecls(node.children, fn)
  }
}

/**
 * Все имена `--x`, упомянутые в тексте.
 *
 * @param {string} text
 * @returns {Set<string>} имена без повторов
 */
export function namesIn(text) {
  return new Set(text.match(NAME_RE) || [])
}

/**
 * Определения токенов в файлах и граф зависимостей «токен → токены из его значений».
 *
 * @param {Node[][]} trees разобранные файлы токенов
 * @returns {{ defined: Set<string>, deps: Map<string, Set<string>>, plainRefs: Set<string> }}
 *   `plainRefs` — имена из значений обычных свойств (не custom) — тоже корни
 */
export function tokenGraph(trees) {
  const defined = new Set()
  const deps = new Map()
  const plainRefs = new Set()
  for (const tree of trees) {
    walkDecls(tree, (decl) => {
      const refs = namesIn(decl.value)
      if (decl.prop.startsWith('--')) {
        defined.add(decl.prop)
        const set = deps.get(decl.prop) || new Set()
        for (const ref of refs) set.add(ref)
        deps.set(decl.prop, set)
      } else {
        for (const ref of refs) plainRefs.add(ref)
      }
    })
  }
  return { defined, deps, plainRefs }
}

/**
 * Токены, которые нужно оставить: корни и всё, на что они ссылаются, транзитивно.
 *
 * @param {Set<string>} defined все объявленные токены
 * @param {Map<string, Set<string>>} deps граф из `tokenGraph`
 * @param {Iterable<string>} roots имена, которые читает код (лишние, не токены, игнорируются)
 * @returns {Set<string>} оставляемые токены
 */
export function closure(defined, deps, roots) {
  const keep = new Set()
  const stack = [...roots].filter(name => defined.has(name))
  while (stack.length) {
    const name = stack.pop()
    if (keep.has(name)) continue
    keep.add(name)
    for (const ref of deps.get(name) || []) {
      if (defined.has(ref) && !keep.has(ref)) stack.push(ref)
    }
  }
  return keep
}

/**
 * Копия дерева без объявлений custom properties, которых нет в `keep`.
 * Пустые блоки (правила и `@layer`/`@media` без содержимого) убираются.
 *
 * @param {Node[]} nodes
 * @param {Set<string>} keep
 * @returns {Node[]} обрезанная копия
 */
export function prune(nodes, keep) {
  /** @type {Node[]} */
  const out = []
  for (const node of nodes) {
    if (node.type === 'decl') {
      if (!node.prop.startsWith('--') || keep.has(node.prop)) out.push(node)
    } else if (node.type === 'block') {
      const children = prune(node.children, keep)
      if (children.length) out.push({ ...node, children })
    } else {
      out.push(node)
    }
  }
  return out
}

/**
 * Дерево обратно в CSS (по объявлению на строку, отступ два пробела).
 *
 * @param {Node[]} nodes
 * @param {string} [indent]
 * @returns {string} CSS
 */
export function stringify(nodes, indent = '') {
  return nodes.map((node) => {
    if (node.type === 'decl') return `${indent}${node.prop}: ${node.value};`
    if (node.type === 'stmt') return `${indent}${node.text};`
    return `${indent}${node.prelude} {\n${stringify(node.children, indent + '  ')}\n${indent}}`
  }).join('\n')
}
