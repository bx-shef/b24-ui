import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

it('links the filter overview and lists filter cards between data and navigation', () => {
  const catalog = readFileSync('docs/content/docs/2.components/0.index.md', 'utf8')
  const sections = catalog.split(/^## /m)
  const data = sections.findIndex(section => section.startsWith('Данные {#data}'))
  expect(data).toBeGreaterThan(0)
  const filter = sections[data + 1]!
  expect(filter).toMatch(/^Фильтрация \{#filter\}/)
  expect(filter).toMatch(/\[[^\]]+\]\(\/docs\/components\/filter\/\)/)
  expect(filter).toContain(':components-list{category="filter"}')
  expect(sections[data + 2]).toMatch(/^Навигация \{#navigation\}/)
})
