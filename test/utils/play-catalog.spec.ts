import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import * as compiler from 'vue/compiler-sfc'
import { playInventory } from '../../docs/utils/playInventory'
import { renderPlayAnswer } from '../../docs/server/utils/playAssistant'
import { prepareChange } from '../../playgrounds/repl/src/playEditor'

const inventory = playInventory(resolve('src/runtime/components'))
const api = new Map(Object.entries(inventory))
const render = (answer: object, before = '') => renderPlayAnswer(JSON.stringify({ message: 'OK', ...answer }), false, api, before)
const apply = (before: string, answer: object) => prepareChange(compiler, before, render(answer, before))
const compile = (code: string) => {
  const { descriptor, errors } = compiler.parse(code)
  expect(errors).toEqual([])
  if (descriptor.scriptSetup) compiler.compileScript(descriptor, { id: 'play' })
  expect(compiler.compileTemplate({ id: 'play', filename: 'App.vue', source: descriptor.template!.content }).errors).toEqual([])
}

describe('Play component catalog', () => {
  it('creates and edits each registered tag, including nested directories', () => {
    expect(api.size).toBeGreaterThanOrEqual(209)
    for (const component of api.keys()) {
      // Exercise the tag and patch paths independently of fixture data.
      const surface = new Map([[component, { props: [], slots: [], emits: [] }]])
      const code = renderPlayAnswer(JSON.stringify({ message: 'OK', items: [{ component }] }), false, surface).code!
      const after = apply(code, { ops: [{ op: 'set', component, props: { class: 'p-2' } }] })
      expect(after).toContain(`<${component} class="p-2"`)
      compile(after)
    }
  })

  it('changes a specific node, moves and removes without losing script or style', () => {
    const before = '<script setup>const intact = 42</script><template><B24Card /><B24Button label="A" /><B24Button label="B" /></template><style>.a{}</style>'
    const after = apply(before, { ops: [
      { op: 'set', component: 'B24Button', index: 1, props: { label: 'Новая' } },
      { op: 'move', component: 'B24Button', index: 1, to: { component: 'B24Card' } },
      { op: 'remove', component: 'B24Button', index: 1 },
      { op: 'insert', component: 'B24Card', items: [{ component: 'ProseH1' }] },
      { op: 'slot', component: 'B24Card', slot: 'footer', items: [{ type: 'text', label: 'Итого' }] }
    ] })
    expect(after).toContain('<script setup>const intact = 42</script><template><B24Button label="Новая" />')
    expect(after).toContain('<template #footer>')
    expect(after).toContain('<ProseH1 />')
    expect(after).toContain('<style>.a{}</style>')
    compile(after)
  })

  it('compiles local data, actions, validation, table and scoped slots', () => {
    const members = (...names: string[]) => names.map(name => ({ name }))
    api.set('B24Table', { props: members('data', 'columns'), slots: [], emits: members('update:globalFilter') })
    api.set('B24Input', { props: [], slots: [], emits: members('update:modelValue') })
    api.set('B24Button', { props: members('onClick', 'label', 'disabled'), slots: [], emits: [] })
    const after = apply('<script setup>const intact = 42</script><template><div /></template>', {
      state: { q: '', rows: [{ name: 'Юлия' }] },
      append: [
        { component: 'B24Input', models: { modelValue: 'q' } },
        { component: 'B24Button', props: { label: 'Добавить' }, disabledWhenEmpty: ['q'], events: { click: { state: 'rows', push: { name: 'q' } } } },
        { component: 'B24Table', bind: { data: 'rows' }, models: { globalFilter: 'q' }, props: { columns: [{ accessorKey: 'name', header: 'Имя' }] }, cells: { name: 'name' } }
      ]
    })
    expect(after).toContain('play_rows.push({ name: play_q })')
    expect(after).toContain('v-model:globalFilter="play_q"')
    expect(after).toContain('row.original.name')
    compile(after)
  })

  it('rejects invented APIs, unsafe nested props, expressions and ambiguous edits', () => {
    for (const node of [
      { component: 'B24Invented' }, { props: { bogus: 1 } }, { props: { as: 'script' } },
      { events: { bogus: { state: 'q', value: 1 } } }, { slots: { missing: [] } },
      { props: { label: { onClick: 'run' } } }, { props: { class: 'url(abc)' } },
      { props: { label: { src: '/file' } } }, { models: { modelValue: 'q()' } }
    ]) expect(() => render({ state: { q: '' }, items: [{ component: 'B24Button', ...node }] })).toThrow()
    expect(() => render({ state: { q: '</script>' }, items: [{ component: 'B24Card' }] })).toThrow()
    expect(() => apply('<template><B24Card/><B24Card/></template>', { ops: [{ op: 'remove', component: 'B24Card' }] })).toThrow()
    expect(() => apply('<template><B24Button :label="name" /></template>', { ops: [{ op: 'set', component: 'B24Button', props: { label: 'B' } }] })).toThrow()
  })
})
