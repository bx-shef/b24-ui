import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { parse } from 'yaml'

const read = (file: string) => readFileSync(file, 'utf8')
const page = (name: string) => read(`docs/content/docs/2.components/${name}.md`)
const metadata = (source: string) => parse(source.split(/^---\s*$/m)[1]!)

it('connects the table skill, filter overview and component references used by MCP', () => {
  const guide = page('filter')
  const recipe = read('skills/b24-ui-nuxt/references/recipes/data-tables.md')
  const catalog = read('skills/b24-ui-nuxt/references/components.md')
  expect(metadata(guide).index).toBe(true)
  expect(recipe).toContain('/docs/components/filter/')
  expect(recipe).toContain('/raw/docs/components/filter.md')
  for (const name of ['dataset-selector', 'entity-selector', 'field-catalog-dialog', 'filter-field', 'filter-panel', 'filter-trigger', 'preset-list']) {
    const source = page(name)
    expect(metadata(source).category, name).toBe('filter')
    expect(metadata(source).index, name).toBeUndefined()
    expect(catalog).toContain(`/raw/docs/components/${name}.md`)
    expect(guide).toContain(`/docs/components/${name}/`)
    const anchor = source.match(/\(\/docs\/components\/filter\/#([\w-]+)\)/)?.[1]
    expect(anchor, name).toBeTruthy()
    expect(guide).toContain(`{#${anchor}}`)
  }
})

it('links filter sources to the current main branch', () => {
  const root = 'https://github.com/bx-shef/b24-ui/blob/main/'
  for (const component of ['DatasetSelector', 'EntitySelector', 'FieldCatalogDialog', 'FilterField', 'FilterPanel', 'FilterTrigger', 'PresetList']) {
    const source = page(component.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase())
    const path = `src/runtime/components/${component}.vue`
    expect(metadata(source).links).toContainEqual(expect.objectContaining({ to: root + path }))
    expect(read(path)).toContain('<script')
  }

  const example = 'playgrounds/nuxt/app/pages/filter-source.vue'
  const guide = page('filter')
  expect(metadata(guide).links).toContainEqual(expect.objectContaining({ to: root + example }))
  expect(guide).toContain('](' + root + example + ')')
  expect(read(example)).toContain('<template>')
  for (const name of ['filter', 'filter-panel']) {
    expect(page(name)).not.toMatch(/github\.com\/bx-shef\/b24-ui\/blob\/(?!main\/)/)
  }
})

it('links the integration guide and FilterPanel to the published CRM recipe', () => {
  const sdk = 'https://b24-js-sdk.bx-shef.by/docs/examples/crm-filter-ui'
  const rows = page('filter').split('{#integration}')[1]!.split('\n').filter(line => line.startsWith('|'))
  expect(rows.some(row => row.includes('](/docs/components/filter-panel/#sdk)'))).toBe(true)
  expect(rows.some(row => row.includes(`](${sdk})`))).toBe(true)
  expect(page('filter-panel')).toContain(`](${sdk})`)
})

it('runs the documented deals service against synthetic SDK responses', () => {
  execFileSync(process.execPath, ['test/smoke/filter-sdk-docs.mjs'])
})
