import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

// Check the released feature, not every badge on the page. Later additions can still be Soon.
const releases = [
  ['2.10', 'scroll-area', '#with-external-scroll-element'],
  ['2.10', 'table', '#with-external-scroll-element'],
  ['2.21', 'bar-list', '#bar-color', 'color?: string'],
  ['2.21', '2.css-variables', '#bar-list'],
  ['2.21', 'dashboard-panel', '12.5'],
  ['2.21', 'dashboard-sidebar', 'Значения по умолчанию зависят'],
  ['2.21.1', 'content-search', '#russian-search'],
  ['2.23', 'chat-prompt', '#with-ai-sdk-queue', 'Если очередь хранит приложение'],
  ['2.23', 'toast', '#disable-pause'],
  ['3.2', 'button', '#trailing-icon'],
  ['3.2', 'form-field', '#disabled'],
  ['3.2', 'modal', '#confirm', '#decision', '#illustrated'],
  ['3.2', 'sidebar', '#resizable', '#peek', '#auto-close', '#persist-width'],
  ['3.2', 'slideover', '#external-actions']
] as const

for (const [version, page, ...features] of releases) {
  it(`marks released ${page} features as ${version}+`, () => {
    const section = page === '2.css-variables' ? '1.getting-started/5.theme' : '2.components'
    const lines = readFileSync(`docs/content/docs/${section}/${page}.md`, 'utf8').split('\n')
    for (const feature of features) {
      const marker = feature.startsWith('#') ? `{${feature}}` : feature
      expect(lines.some(line => line.includes(marker) && line.includes(`:badge{label="${version}+"`)), marker).toBe(true)
    }
  })
}
