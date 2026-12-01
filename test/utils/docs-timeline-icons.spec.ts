import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { parse } from 'yaml'

/**
 * Страница Timeline: индикатор элемента — `B24Avatar` с `item.icon` (или `item.avatar`). Без них
 * Avatar рисует пустой круг с `&nbsp;` — так выглядели все блоки `::component-code` страницы, пока
 * в их `items` не было `icon` (у nuxt/ui они есть: `i-lucide-rocket` и т. д.). Иконка — строка
 * `i-bx24-…`, существующая в коллекции `@bxshefby/icons-json`.
 */
const root = process.cwd()
const require = createRequire(resolve(root, 'docs/package.json'))
const icons = (require('@bxshefby/icons-json/icons.json') as { icons: Record<string, unknown> }).icons

const md = readFileSync(resolve(root, 'docs/content/docs/2.components/timeline.md'), 'utf-8')
const blocks = [...md.matchAll(/::component-code\n---\n([\s\S]*?)\n---\n::/g)]
  .map(m => parse(m[1]!) as { props?: { items?: { icon?: string, avatar?: unknown }[] } })

describe('docs: Timeline — у элементов ::component-code есть иконка', () => {
  it('блоки с items найдены', () => {
    expect(blocks.filter(b => b.props?.items?.length).length).toBeGreaterThanOrEqual(6)
  })

  it('каждый элемент — с icon или avatar, иначе индикатор пустой', () => {
    const empty = blocks.flatMap((b, i) => (b.props?.items || [])
      .map((item, j) => ({ item, at: `блок ${i + 1}, элемент ${j + 1}` }))
      .filter(({ item }) => !item.icon && !item.avatar)
      .map(({ at }) => at))
    expect(empty).toEqual([])
  })

  it('иконка — имя из коллекции bx24', () => {
    const names = blocks.flatMap(b => (b.props?.items || []).map(item => item.icon).filter(Boolean)) as string[]
    const missing = names.filter(name => !name.startsWith('i-bx24-') || !icons[name.slice('i-bx24-'.length)])
    expect(missing).toEqual([])
  })
})
