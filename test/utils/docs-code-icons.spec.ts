import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { glob } from 'tinyglobby'
import { parse } from 'yaml'

/**
 * Иконки в блоках `::component-code` документации.
 *
 * 1. Каждое имя `i-bx24-…` в блоке есть в установленной коллекции `@bxshefby/icons-json`
 *    и это сама иконка, а не алиас (алиасы — старые имена, их убирают из коллекции).
 * 2. На страницах ниже у nuxt/ui у каждого элемента `items` есть `icon` (`i-lucide-…`), и мы
 *    повторяем это: на Timeline без иконки индикатор — пустой круг (b24-ui#204), в меню, вкладках,
 *    крошках и списках пример без иконок беднее апстрима. Иконка — `icon` или `avatar` элемента.
 *    Соответствия `i-lucide-*` → bx24 — `.sync/icon-map.json`.
 */
const root = process.cwd()
const require = createRequire(resolve(root, 'docs/package.json'))
const collection = require('@bxshefby/icons-json/icons.json') as { icons: Record<string, unknown>, aliases?: Record<string, unknown> }

type Block = { page: string, anchor: string, line: number, text: string, props: Record<string, any> }

function blocks(page: string): Block[] {
  const lines = readFileSync(resolve(root, 'docs/content/docs', page), 'utf-8').split('\n')
  const out: Block[] = []
  let anchor = ''
  lines.forEach((line, i) => {
    anchor = line.match(/^#{2,4}\s.*\{#([^}]+)\}/)?.[1] ?? anchor
    const m = line.match(/^(\s*)::component-code\b/)
    if (!m || lines[i + 1]?.trim() !== '---') return
    const body: string[] = []
    for (let j = i + 2; j < lines.length && lines[j]!.trim() !== '---'; j++) body.push(lines[j]!.slice(m[1]!.length))
    const text = body.join('\n')
    let props: Record<string, any> = {}
    try {
      props = ((parse(text) || {}) as { props?: Record<string, any> }).props || {}
    } catch {
      // Невалидный для `yaml` блок: имена иконок всё равно проверяются по тексту.
    }
    out.push({ page, anchor, line: i + 1, text, props })
  })
  return out
}

const pages = await glob('**/*.md', { cwd: resolve(root, 'docs/content/docs') })
const all = pages.flatMap(blocks)

/**
 * Страница → разделы (якоря `{#…}`), где у nuxt/ui иконка есть у каждого элемента `items`
 * (у Command Palette — `groups[].items`). Блоки `::component-code` этих разделов проверяются целиком.
 */
const REQUIRED: Record<string, string[]> = {
  '2.components/accordion.md': ['items', 'multiple', 'collapsible', 'unmount', 'disabled', 'trailing-icon'],
  '2.components/breadcrumb.md': ['usage', 'items', 'separator-icon', 'color'],
  '2.components/command-palette.md': ['placeholder', 'size', 'icon', 'trailing-icon', 'loading', 'close', 'close-icon', 'back', 'back-icon', 'disabled'],
  '2.components/context-menu.md': ['modal', 'disabled'],
  '2.components/dropdown-menu.md': ['usage', 'items', 'content', 'filter', 'arrow', 'modal', 'disabled'],
  '2.components/listbox.md': ['usage', 'items', 'multiple', 'value-key', 'filter', 'selected-icon', 'size', 'loading', 'disabled', 'with-description-in-items'],
  '2.components/navigation-menu.md': ['usage', 'items', 'trailing-icon', 'unmount'],
  '2.components/progress-group.md': ['usage'],
  '2.components/select-menu.md': ['search-input'],
  '2.components/tabs.md': ['items', 'content', 'unmount'],
  '2.components/timeline.md': ['usage', 'items', 'color', 'size', 'orientation', 'reverse'],
  '2.components/toggle-group.md': ['usage', 'multiple']
}

const lists = (props: Record<string, any>): unknown[] => [...(props.items || []), ...(props.groups || []).flatMap((g: any) => g.items || [])]

/** Элементы списка вглубь: группы (массив в массиве) и `children`; разделители и подписи — без иконки. */
function elements(list: unknown): Record<string, any>[] {
  if (!Array.isArray(list)) return []
  return list.flatMap((item): Record<string, any>[] => {
    if (Array.isArray(item)) return elements(item)
    if (!item || typeof item !== 'object') return []
    const el = item as Record<string, any>
    const own = el.type === 'separator' || el.type === 'label' ? [] : [el]
    return [...own, ...elements(el.children)]
  })
}

describe('docs: иконки в ::component-code', () => {
  it('блоки найдены', () => {
    expect(all.length).toBeGreaterThan(300)
  })

  it('каждое i-bx24-… — иконка коллекции, не алиас', () => {
    const wrong = all.flatMap(b => [...b.text.matchAll(/i-bx24-[a-z0-9-]+/g)]
      .map(m => m[0].slice('i-bx24-'.length))
      .filter(name => !collection.icons[name] || collection.aliases?.[name])
      .map(name => `${b.page}:${b.line} ${name}${collection.aliases?.[name] ? ' (алиас)' : ''}`))
    expect(wrong).toEqual([])
  })

  it.each(Object.entries(REQUIRED))('%s: у каждого элемента items есть icon или avatar', (page, anchors) => {
    const own = all.filter(b => b.page === page && anchors.includes(b.anchor) && elements(lists(b.props)).length)
    // Каждый раздел найден: переименованный якорь или убранный блок не делают проверку пустой.
    expect([...new Set(own.map(b => b.anchor))].sort()).toEqual([...anchors].sort())
    const empty = own.flatMap(b => elements(lists(b.props))
      .filter(el => !el.icon && !el.avatar)
      .map(el => `#${b.anchor}, строка ${b.line}: ${el.label ?? el.title ?? JSON.stringify(el).slice(0, 40)}`))
    expect(empty).toEqual([])
  })
})
