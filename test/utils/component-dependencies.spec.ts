import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { dependencies } from '../../package.json'

// Public component declarations are re-exported even for a Button-only consumer.
// Workspace hoisting can hide missing dependencies in playground builds.
describe('published component dependencies', () => {
  it.each([
    'components/Carousel.vue',
    'components/Editor.vue',
    'components/EditorDragHandle.vue',
    'components/EditorToolbar.vue',
    'components/Table.vue',
    'composables/useEditorMenu.ts',
    'types/editor.ts',
    'utils/editor.ts'
  ])('declares the editor, carousel and table imports of %s', (file) => {
    const source = readFileSync(`src/runtime/${file}`, 'utf8')
    const imports = source.matchAll(/(?:from|import|declare module)\s*\(?['"](@tiptap\/[\w-]+|embla-carousel[\w-]*|@tanstack\/(?:vue-table|table-core))(?=[/'"])/g)
    const packages = new Set(Array.from(imports, match => match[1]!))
    expect(packages.size).toBeGreaterThan(0)
    for (const name of packages) {
      expect(Object.hasOwn(dependencies, name), name).toBe(true)
    }
  })
})
