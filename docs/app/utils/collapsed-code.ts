/**
 * Свёрнутый код («Показать код», `::code-collapse`) в разметке сервера: видны первые строки (блок
 * высотой 200px), а подсвеченные строки ниже — сотни узлов DOM на пример. На странице Table свёрнутых
 * блоков 29, и в них ~16 тыс. из ~22 тыс. узлов страницы (bx-shef/b24-ui#218).
 *
 * `trimCollapsedCode()` оставляет подсветку первых `keep` строк каждого свёрнутого `<pre>`, а остальные
 * строки кладёт одним текстовым узлом без подсветки. Код целиком остаётся в HTML (поиск, агенты, без
 * JS), высота и видимая часть блока те же: строки подсветки — блочные `span.line` с переводом строки
 * внутри, текст после них в `<pre>` идёт такими же строками. Копирование берёт код из свойства `code`
 * у `<pre>`, а не из разметки. При разворачивании CodeMarkdown рисует блок заново с полной подсветкой.
 *
 * Дерево разбора не меняется: копируются только узлы на пути к обрезанным `<code>` (кеш разбора общий).
 */

type Node = {
  type: string
  tag?: string
  value?: string
  props?: Record<string, any>
  children?: Node[]
}

/** Сколько строк подсветки оставить: видимая часть свёрнутого блока — 200px, это ~9 строк */
export const COLLAPSED_HIGHLIGHT_LINES = 15

function textOf(node: Node): string {
  if (node.type === 'text') return node.value ?? ''
  return (node.children ?? []).map(textOf).join('')
}

function isLine(node: Node) {
  const cls = node.props?.class ?? node.props?.className
  const list = Array.isArray(cls) ? cls : String(cls ?? '').split(/\s+/)
  return node.type === 'element' && node.tag === 'span' && list.includes('line')
}

/** `<code>` с подсвеченными строками: первые `keep` строк как есть, остальное — одним текстом */
function trimCode(code: Node, keep: number): Node {
  const children = code.children ?? []
  if (children.length <= keep || !children.every(isLine)) return code
  const rest = children.slice(keep).map(textOf).join('')
  return { ...code, children: [...children.slice(0, keep), { type: 'text', value: rest }] }
}

function trimPre(pre: Node, keep: number): Node {
  let changed = false
  const children = (pre.children ?? []).map((child) => {
    if (child.type !== 'element' || child.tag !== 'code') return child
    const next = trimCode(child, keep)
    changed ||= next !== child
    return next
  })
  return changed ? { ...pre, children } : pre
}

function walk(node: Node, inCollapse: boolean, keep: number): Node {
  if (node.type !== 'element' && node.type !== 'root') return node
  if (inCollapse && node.tag === 'pre') return trimPre(node, keep)
  const collapse = inCollapse || node.tag === 'code-collapse'
  let changed = false
  const children = (node.children ?? []).map((child) => {
    const next = walk(child, collapse, keep)
    changed ||= next !== child
    return next
  })
  return changed ? { ...node, children } : node
}

/** Дерево разбора MDC ({ body, data }) с обрезанной подсветкой свёрнутого кода */
export function trimCollapsedCode<T extends { body: any }>(ast: T, keep = COLLAPSED_HIGHLIGHT_LINES): T {
  const body = walk(ast.body as Node, false, keep)
  return body === ast.body ? ast : { ...ast, body }
}
