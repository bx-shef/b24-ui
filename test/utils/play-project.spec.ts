import * as compiler from 'vue/compiler-sfc'
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { expect, it } from 'vitest'
import { linkedExample } from '../../docs/app/utils/play-projects'
import { checkImportMap, checkProject } from '../../playgrounds/repl/src/playProject'

it.each([
  ['editor-toolbar-custom-slot-example', 'editor/EditorToolbarCustomSlotExample.vue', 'EditorLinkPopover.vue'],
  ['table-fetch-example', 'table/TableFetchExample.vue', 'rows.ts'],
  ['theme-deep-example', 'theme/ThemeDeepExample.vue', 'MyButton.vue']
])('opens a bounded local project for %s', (name, path, sibling) => {
  const raw = readFileSync('docs/app/components/content/examples/' + path, 'utf8')
  const url = linkedExample(name, raw, { baseUrl: '/ui' })!
  expect(url).toMatch(/^\/ui\/play\/#/)
  const files = JSON.parse(inflateSync(Buffer.from(url.split('#')[1]!, 'base64')).toString())
  checkProject(compiler, files)
  expect(Object.keys(files)).toEqual(['App.vue', sibling])
  expect(files['App.vue']).toContain('./' + sibling)
  expect(files['App.vue']).not.toMatch(/useLazyFetch|jsonplaceholder|pravatar/)
  expect(linkedExample(name, raw.replace('<script setup lang="ts">', '<script setup lang="ts">\nimport x from "../private"'))).toBeNull()
})

it('rejects a custom import map or a scoped redirect', () => {
  const imports = { vue: './vue.js' }
  checkImportMap({ imports, scopes: {} }, imports)
  expect(() => checkImportMap({ imports: { vue: 'https://example.test/' } }, imports)).toThrow()
  expect(() => checkImportMap({ imports, scopes: { '/': imports } }, imports)).toThrow()
})
