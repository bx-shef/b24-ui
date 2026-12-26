import { expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import PlayProjectFiles from '../../playgrounds/repl/src/components/PlayProjectFiles.vue'
import * as compiler from 'vue/compiler-sfc'
import { actionFiles, withEditorAction } from '../../playgrounds/repl/src/playProject'
import { exportDocument, readDocument } from '../../playgrounds/repl/src/projectDocument'

const encode = (items: unknown[]) => new TextEncoder().encode(JSON.stringify(['b24-play/1', items]))
const app = ['App.vue', '<template><p>Компания</p></template>']

it('round trips the editor action without losing source text or adding hidden files', () => {
  const project = { 'App.vue': withEditorAction(source => compiler.parse(source), '', true), ...actionFiles }
  const encoded = exportDocument(compiler, project)
  const copy = readDocument(new TextEncoder().encode(encoded))
  expect(copy).toEqual(project)
  expect(Object.getPrototypeOf(copy)).toBeNull()
  expect(exportDocument(compiler, copy)).toBe(encoded)
})

it.each(['App.vue', 'App.Vue', 'app.vue', '../Card.vue', 'view/Card.vue', 'src\\a.vue', '.env', 'CON.ts', 'index.js', 'tsconfig.json', 'import-map.json', 'a.vue.ts', 'x'.repeat(65) + '.ts'])('rejects duplicate or invalid file %s', (name) => {
  expect(() => readDocument(encode([app, [name, 'a']]))).toThrow()
})

it('enforces document and UTF-8 byte limits before accepting files', () => {
  expect(() => readDocument(new Uint8Array(32001))).toThrow(/32 000/)
  expect(() => readDocument(new Uint8Array([255]))).toThrow()
  expect(() => readDocument(encode([['App.vue', 'Я'.repeat(10001)]]))).toThrow(/20 000/)
  expect(() => readDocument(encode([app, ...Array.from({ length: 8 }, (_, i) => ['a' + i + '.ts', ''])]))).toThrow()
  for (const invalid of [[], [['Other.vue', '']], [['App.vue', ' ']], [app, ['a.ts', 1]], [app, ['a.ts', String.fromCharCode(0xD800)]]]) {
    expect(() => readDocument(encode(invalid))).toThrow()
  }
})

it('reads unsupported sources and rejects unresolved imports on export', () => {
  const source = '<script setup>import X from "./Missing.vue"</script><template><X /></template>'
  const files = readDocument(encode([['App.vue', source]]))
  expect(files['App.vue']).toBe(source)
  expect(() => exportDocument(compiler, files)).toThrow(/импорт/)
})

it('renders the selected file as literal text without replacing or serializing the current project', async () => {
  const files = { 'App.vue': 'current' }
  const serialize = vi.fn(() => '')
  const panel = mount(PlayProjectFiles, {
    props: { files, serialize, active: 'App.vue', editFile: () => true, commit: vi.fn() },
    global: { stubs: { Button: true, Badge: true, Modal: { template: '<section><slot name="body" /></section>' } } }
  })
  try {
    const source = '<button>Текст</button>'
    const bytes = encode([['App.vue', source]])
    const input = panel.get('input[type=file]')
    Object.defineProperty(input.element, 'files', { value: [{ name: 'play-project.json', size: bytes.length, arrayBuffer: async () => bytes.buffer }] })
    await input.trigger('change')
    await flushPromises()
    const pre = panel.get('pre').element
    expect(pre.textContent).toBe(source)
    expect(pre.childElementCount).toBe(0)
    expect(files).toEqual({ 'App.vue': 'current' })
    expect(serialize).not.toHaveBeenCalled()
  } finally {
    panel.unmount()
  }
})
