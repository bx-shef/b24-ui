import * as compiler from 'vue/compiler-sfc'
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { expect, it } from 'vitest'
import { compileScript, parse } from 'vue/compiler-sfc'
import { linkedExample } from '../../docs/app/utils/play-projects'
import { actionFiles, checkCompanion, checkImportMap, checkProject, companionRequest, companionSnapshot, companionState, wantsEditorAction, withEditorAction } from '../../playgrounds/repl/src/playProject'

const app = '<script setup>const label = "Текст"</script><template><B24Editor v-slot="{ editor }"><B24EditorToolbar :editor="editor" /></B24Editor></template>'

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

it('adds the local action without replacing an existing editor or importing prompt text', () => {
  expect(wantsEditorAction('Добавь в toolbar «Сократи выделенное»')).toBe(true)
  expect(wantsEditorAction('Добавь локальную кнопку «Сократи выделенное» без API')).toBe(true)
  expect(wantsEditorAction('Сделай аудит панели «Сократи выделенное»')).toBe(false)
  expect(wantsEditorAction('Как добавить «Сократи выделенное»?')).toBe(false)
  const code = withEditorAction(parse, app, false)
  expect(code).toContain('const label = "Текст"')
  expect(code).toContain('<B24EditorToolbar :editor="editor" />')
  expect(code).toContain('<ShortenSelection :editor="editor" />')
  expect(compileScript(parse(code).descriptor, { id: 'new', inlineTemplate: true }).content).toContain('ShortenSelection')
  expect(() => withEditorAction(parse, code, false)).toThrow()
  expect(() => withEditorAction(parse, app.replace('editor }', 'other }'), false)).toThrow()
  expect(() => withEditorAction(parse, '<template/>', false)).toThrow()
  expect(withEditorAction(parse, '<template/>', true)).toContain('B24Editor')
})

it('does not remove a manually edited file, overwrite a name or traverse paths', () => {
  const files = { 'App.vue': app, 'Other.vue': '<template />' }
  const before = companionState(files, false)
  expect(companionState({ ...files, ...actionFiles }, true)).toBe(before)
  expect(companionState({ ...files, 'Other.vue': 'manual' }, false)).not.toBe(before)
  expect(() => companionState({ ...files, ...actionFiles, 'ai-actions.ts': 'manual' }, true)).toThrow()
  expect(() => companionState({ ...files, 'ai-actions.ts': '' }, false)).toThrow()
  expect(() => companionState({ ...files, '../Other.vue': '' }, false)).toThrow()
  expect(() => companionState({ ...files, 'Huge.ts': 'x'.repeat(32000) }, false)).toThrow()
})

it.each(['import "../other.ts"', 'import("./x.ts")', 'export * from "https://example.test/"', 'import "./absent.ts"'])('rejects unsupported dependencies %s', (source) => {
  expect(() => checkProject(compiler, { 'App.vue': app, 'a.ts': source })).toThrow()
})

it('rejects a custom import map or a scoped redirect', () => {
  const imports = { vue: './vue.js' }
  checkImportMap({ imports, scopes: {} }, imports)
  expect(() => checkImportMap({ imports: { vue: 'https://example.test/' } }, imports)).toThrow()
  expect(() => checkImportMap({ imports, scopes: { '/': imports } }, imports)).toThrow()
})

it('limits file scope and rejects changes to the project before commit and undo', () => {
  const files = { 'App.vue': app, 'Box.vue': 'before', 'data.ts': 'export const n = 1' }
  expect(companionRequest('В Box.vue измени подпись')).toBe('Box.vue')
  for (const file of ['../Box.vue', 'data.ts', '/Box.vue', 'Box.vue.js', 'Box.vue?']) {
    expect(companionRequest('В ' + file + ' измени подпись')).toBeUndefined()
    expect(() => companionSnapshot(files, file)).toThrow()
  }
  const edit = { ...companionSnapshot(files, 'Box.vue'), after: 'next' }
  expect(() => checkCompanion(files, edit, false)).not.toThrow()
  const max = { ...edit, after: 'a'.repeat(20000) }
  expect(() => checkCompanion(files, max, false)).not.toThrow()
  expect(() => checkCompanion({ ...files, 'Box.vue': max.after }, max, true)).not.toThrow()
  expect(() => checkCompanion(files, { ...max, after: max.after + 'x' }, false)).toThrow()
  expect(() => checkCompanion({ ...files, 'Box.vue': 'next' }, edit, true)).not.toThrow()
  for (const name of Object.keys(files)) {
    expect(() => checkCompanion({ ...files, [name]: 'edited' }, edit, false)).toThrow()
    expect(() => checkCompanion({ ...files, 'Box.vue': 'next', [name]: 'edited' }, edit, true)).toThrow()
  }
})
