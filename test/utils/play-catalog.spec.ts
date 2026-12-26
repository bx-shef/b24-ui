import { readdirSync } from 'node:fs'
import { componentPage } from '../../docs/utils/playGuide'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import * as compiler from 'vue/compiler-sfc'
import { playInventory } from '../../docs/utils/playInventory'
import { checkFeedback } from '../../docs/server/utils/playCatalog'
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
  it('links the inventory to actual component and typography pages', () => {
    for (const [section, dir] of [['components', '2.components'], ['typography', '4.typography']] as const) {
      const pages = readdirSync(resolve('docs/content/docs', dir)).filter(file => file.endsWith('.md') && !file.endsWith('.index.md') && file !== 'chat.md').map(file => file.replace(/^\d+\./, '').replace(/\.md$/, ''))
      const slugs = [...api.keys()].map(componentPage).filter(page => page?.section === section).map(page => page!.slug)
      expect([...new Set(slugs)].sort()).toEqual(pages.sort())
    }
    expect(inventory.B24ContentNavigation!.emits).toContainEqual({ name: 'update:modelValue' })
    expect(inventory.B24ContentNavigation!.props.map(p => p.name)).not.toContain('modelValue')
  })

  it('requires both sides of a model on creation and edits', () => {
    const state = { visible: true }
    const models = { open: 'visible' }
    expect(() => render({ state, items: [{ component: 'B24Alert', models }] })).toThrow('Нет такой модели')
    expect(() => apply('<template><B24Alert /></template>', { state, ops: [{ op: 'set', component: 'B24Alert', models }] })).toThrow('Нет такой модели')
    const label = { label: 'visible' }
    expect(() => render({ state, items: [{ component: 'B24Button', models: label }] })).toThrow('Нет такой модели')
    expect(() => apply('<template><B24Button /></template>', { state, ops: [{ op: 'set', component: 'B24Button', models: label }] })).toThrow('Нет такой модели')
    for (const field of ['props', 'bind', 'models']) {
      expect(() => render({ state, items: [{ component: 'B24Calendar', [field]: { placeholder: 'visible' } }] })).toThrow('DateValue')
    }
    expect(render({ state, items: [{ component: 'B24PromoModal', props: { title: 'Окно' }, models }] }).code).toContain('v-model:open')
  })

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
    expect(after).not.toContain('label="A"')
    expect(after.match(/<B24Button/g)).toHaveLength(1)
    expect(after).toContain('<template #footer>')
    expect(after).toContain('<ProseH1 />')
    expect(after).toContain('<style>.a{}</style>')
    compile(after)
  })

  it('compiles local data, actions, validation, table and scoped slots', () => {
    const members = (...names: string[]) => names.map(name => ({ name }))
    api.set('B24Table', { props: members('data', 'columns', 'globalFilter'), slots: [], emits: members('update:globalFilter') })
    api.set('B24Button', { props: members('onClick', 'label', 'disabled'), slots: [], emits: [] })
    const after = apply('<script setup>const intact = 42</script><template><div /></template>', {
      state: { q: '', rows: [{ name: 'Юлия' }] },
      append: [
        { component: 'B24Input', models: { modelValue: 'q' } },
        { component: 'B24Button', props: { label: 'Добавить' }, disabledWhenEmpty: ['q'], events: { click: { state: 'rows', push: { name: 'q' } } } },
        { component: 'B24Table', bind: { data: 'rows' }, models: { globalFilter: 'q' }, props: { columns: [{ accessorKey: 'name', header: 'Имя' }] }, cells: { name: 'name' } }
      ]
    })
    expect(after).toContain('play_rows.push({ name: String(play_q ?? \'\') })')
    expect(after).toContain('v-model:globalFilter="play_q"')
    expect(after).toContain('row.original.name')
    compile(after)
  })

  it('reuses imports regardless of quotes and checks identifiers on a valid model', () => {
    const before = '<script setup>import {ref as playRef} from "vue"</script><template><div /></template>'
    const after = apply(before, { state: { q: '' }, append: [{ component: 'B24Input', models: { modelValue: 'q' } }] })
    expect(after.match(/as playRef/g)).toHaveLength(1)
    compile(after)
    expect(() => render({ items: [{ component: 'B24Input', models: { modelValue: 'q()' } }] })).toThrow('Недопустимое имя')
    expect(() => render({ items: [{ component: 'B24Editor', props: { contentType: 'markdown', modelValue: '![image](/asset)' } }] })).toThrow('локального ввода')
  })

  it('keeps local scope and validates default and item slots', () => {
    expect(() => apply('<template><B24Card v-for="row in rows"><B24Button :label="row.name" /></B24Card><B24Input /></template>', {
      ops: [{ op: 'move', component: 'B24Button', to: { component: 'B24Input' } }]
    })).toThrow('родителя')
    expect(() => render({ ops: [{ op: 'insert', component: 'B24Table', items: [{ type: 'text', label: 'A' }] }] })).toThrow('слота')
    const code = render({ items: [
      { component: 'ProseNote', items: [{ type: 'text', label: 'Важно' }] },
      { component: 'B24Tabs', props: { items: [{ label: 'A', slot: 'details' }] }, slots: { details: [{ type: 'text', label: 'Детали' }] } }
    ] }).code!
    expect(code).toContain('#details')
    compile(code)
    expect(inventory.B24Table!.emits).toContainEqual({ name: 'update:globalFilter' })
    expect(inventory.B24Input!.emits).toContainEqual({ name: 'update:modelValue' })
  })

  it('uses the editor slot for toolbar children and keeps managed bindings editable', () => {
    const code = render({ items: [{ component: 'B24Editor', items: [{ component: 'B24EditorToolbar' }] }] }).code!
    expect(code.match(/<B24Editor /g)).toHaveLength(1)
    compile(code)
    const after = apply('<template><B24Editor /></template>', { ops: [{ op: 'insert', component: 'B24Editor', items: [{ component: 'B24EditorToolbar' }] }] })
    expect(after).toContain('v-slot="{ editor }"')
    compile(after)
    const input = render({ state: { first: '', second: '' }, items: [{ component: 'B24Input', models: { modelValue: 'first' } }] }).code!
    expect(apply(input, { ops: [{ op: 'set', component: 'B24Input', models: { modelValue: 'second' } }] })).toContain('v-model="play_second"')
  })

  it('rejects network-capable data and oversized partial edits', () => {
    expect(() => render({ items: [{ component: 'B24Icon', props: { name: 'i-bx24-unknown-test' } }] })).toThrow('иконка')
    expect(() => render({ items: [{ component: 'ProsePrompt', bind: { actions: 'list' } }] })).toThrow('копирование')
    expect(() => render({ state: { rows: [], text: '' }, items: [{ component: 'B24Button', events: { click: { state: 'rows', push: { href: 'text' } } } }] })).toThrow('локальные данные')
    expect(() => render({ append: Array.from({ length: 50 }, () => ({ type: 'text', label: 'A'.repeat(420) })) })).toThrow('Слишком много изменений')
    api.set('B24EditorDragHandle', { props: [], slots: [], emits: [{ name: 'nodeChange' }] })
    expect(render({ state: { changed: false }, items: [{ component: 'B24EditorDragHandle', events: { nodeChange: { state: 'changed', value: true } } }] }).code).toContain('@nodeChange=')
  })

  it('keeps editor context through layouts, explicit slots and kebab-case tags', () => {
    const toolbar = { component: 'B24EditorToolbar' }
    const code = render({ items: [{ component: 'B24Editor', slots: { default: [{ type: 'row', items: [toolbar] }] } }] }).code!
    expect(code.match(/<B24Editor /g)).toHaveLength(1)
    compile(code)
    for (const markup of ['<b24-editor/>', '<B24Editor><template #default>Текст</template></B24Editor>', '<B24Editor v-slot="{ editor, handlers }">Текст</B24Editor>', '<B24Editor><template #default="{ editor }">Текст</template></B24Editor>']) {
      const after = apply('<template>' + markup + '</template>', { ops: [{ op: 'insert', component: 'B24Editor', items: [toolbar] }] })
      const replacement = apply(after, { ops: [{ op: 'slot', slot: 'default', component: 'B24Editor', items: [toolbar] }] })
      expect(replacement).not.toContain('Текст')
      expect(replacement.match(/<B24EditorToolbar/g)).toHaveLength(1)
      compile(replacement)
      expect(after.match(/\{ editor(?:, handlers)? \}/g)).toHaveLength(1)
      compile(after)
    }
    for (const name of ['B24Tabs', 'B24Accordion']) expect(inventory[name]!.emits).toContainEqual({ name: 'update:modelValue' })
    expect(inventory.B24Modal!.emits).toContainEqual({ name: 'update:open' })
  })

  it('checks tab slot edits against the current document and allows local action changes', () => {
    const tabs = render({ items: [{ component: 'B24Tabs', props: { items: [{ label: 'A', slot: 'details' }] } }] }).code!
    const setSlot = (slot: string) => apply(tabs, { ops: [{ op: 'slot', component: 'B24Tabs', slot, items: [{ type: 'text', label: 'Новое' }] }] })
    const js = `<template><B24Tabs :items="[{slot: 'details'}]" /></template>`
    compile(apply(js, { ops: [{ op: 'slot', component: 'B24Tabs', slot: 'details', items: [{ type: 'text', label: 'A' }] }] }))
    expect(setSlot('details')).toContain('#details')
    expect(() => setSlot('invented')).toThrow('слота')
    const button = render({ state: { rows: [], text: '', open: true }, items: [{ component: 'B24Button', events: { click: [{ state: 'rows', push: { name: 'text' } }, { state: 'open', value: false }] } }] }).code!
    expect(apply(button, { ops: [{ op: 'set', component: 'B24Button', events: { click: { state: 'open', toggle: true } } }] })).toContain('play_open = !play_open')
    expect(() => render({ state: { rows: [], text: '' }, items: [{ component: 'B24Button', events: { click: { state: 'rows', push: { labelHtml: 'text' } } } }] })).toThrow('локальные данные')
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

it('shares validated PromoModal paths with Play, rejects markup and preserves other slots', () => {
  const message = 'Нарисовать'
  const shapes = [{ d: 'M40 110 L95 165 L200 45', stroke: '#28AA70', strokeWidth: 12 }]
  const promoArtwork = { title: 'Готово', description: 'Отправлено', shapes }
  const raw = JSON.stringify({ message, promoArtwork })
  const example = renderPlayAnswer(raw)
  expect(example.code).toContain('prefers-reduced-motion')
  expect(compiler.parse(example.code!).errors).toEqual([])
  expect(renderPlayAnswer(raw, true)).toEqual({ message })
  expect(() => renderPlayAnswer(raw.replace('M40', '<script>'))).toThrow()
  const before = '<template><B24PromoModal title="Итог"><B24Button label="Открыть" /><template #character>Старое</template></B24PromoModal></template>'
  const api = new Map([['B24PromoModal', { slots: [{ name: 'character' }, { name: 'default' }], props: [], emits: [] }]])
  const op = { op: 'slot', component: 'B24PromoModal', slot: 'character', items: [{ type: 'artwork', shapes }] }
  const result = renderPlayAnswer(JSON.stringify({ message, ops: [op] }), false, api, before)
  const after = prepareChange(compiler, before, result)
  expect(after).toContain('<svg')
  expect(after).not.toContain('promo-colors')
  expect(() => renderPlayAnswer(JSON.stringify({ message, ops: [{ ...op, op: 'insert' }] }), false, api, before)).toThrow()
  expect(after).toContain('Открыть')
  expect(after).not.toContain('Старое')
  expect(() => renderPlayAnswer(JSON.stringify({ message, ops: [op] }).replace('#28AA70', 'url(https://example.org)'), false, api, before)).toThrow()
})

describe('observable local actions', () => {
  const generate = (answer: object) => renderPlayAnswer(JSON.stringify({ message: 'OK', ...answer }), false, api, '', [], false, true)

  it('shows plain description list values while preserving explicit keys, slots and heterogeneous data', () => {
    const items = [{ label: 'Ответственный', value: 'Ирина' }, { label: 'Дата', value: 'Вчера' }]
    const component = 'B24DescriptionList'
    const code = (props: object, extra = {}) => generate({ items: [{ component, props, ...extra }] }).code!
    const visible = code({ items })
    expect(visible).toContain('descriptionKey="value"')
    compile(visible)
    expect(generate({ state: { rows: items }, items: [{ component, bind: { items: 'rows' } }] }).code).not.toContain('descriptionKey="value"')
    expect(code({ items, descriptionKey: 'label' })).not.toContain('descriptionKey="value"')
    expect(code({ items: [...items, { label: 'Срок', description: 'Завтра' }] })).not.toContain('descriptionKey=')
    expect(code({ items }, { slots: { description: [{ type: 'text', label: 'Скрыто' }] } })).not.toContain('descriptionKey=')
    expect(() => code({ items: [{ label: 'Имя', value: '<script>' }] })).toThrow()
  })

  it('requires a way to open an initially closed window without a trigger', () => {
    for (const component of ['B24Modal', 'B24Slideover']) {
      const body = [{ type: 'text', label: 'Данные' }]
      const panel = { component, models: { open: 'visible' }, slots: { body } }
      const button = { component: 'B24Button', props: { label: 'Показать' } }
      const state = { visible: false }
      expect(() => generate({ state, items: [button, panel] })).toThrow('кнопки открытия')
      expect(() => generate({ state, items: [panel, { ...button, events: { click: { state: 'visible', value: false } } }] })).toThrow('кнопки открытия')
      const opener = { ...button, events: { click: { state: 'visible', toggle: true } } }
      expect(() => generate({ state, items: [{ ...panel, slots: { body: [opener] } }] })).toThrow('кнопки открытия')
      expect(() => generate({ state, items: [{ component, bind: { open: 'visible' }, slots: { body } }] })).toThrow('кнопки открытия')
      expect(() => generate({ state, items: [{ ...panel, items: [{ ...button, props: { disabled: true } }] }] })).toThrow('кнопки открытия')
      expect(() => generate({ state, items: [panel, { component, props: { open: false }, slots: { body: [opener] } }] })).toThrow('кнопки открытия')
      compile(generate({ state, items: [{ ...panel, items: [{ type: 'row', items: [button] }] }] }).code!)
      compile(generate({ state, items: [panel, { ...panel, items: [button] }] }).code!)
      compile(generate({ state, items: [{ ...panel, items: [button] }] }).code!)
      compile(generate({ state, items: [panel, { ...button, events: { click: { state: 'visible', value: true } } }] }).code!)
      compile(generate({ state: { visible: true }, items: [panel] }).code!)
    }
  })

  it('rejects a title-only form with lost fields and unused state', () => {
    expect(() => generate({ state: { name: '', saved: '' }, items: [{ component: 'B24Card', props: { title: 'Новая сделка' } }] })).toThrow('Объявлены данные')
    expect(() => generate({ items: [{ component: 'B24Card', children: [{ type: 'input', label: 'Имя' }] }] })).toThrow('items')
  })

  it('rejects a promise to save on an inert control', () => {
    expect(() => generate({ message: 'Кнопка сохраняет данные', items: [{ type: 'button', label: 'Сохранить' }] })).toThrow('нет обработчика')
  })

  it('rejects a static status after a write and accepts a live binding', () => {
    const finish = { component: 'B24Button', props: { label: 'Завершить' }, events: { click: { state: 'status', value: 'Выполнено' } } }
    const state = { status: 'В работе' }
    expect(() => generate({ state, items: [finish, { component: 'B24Badge', props: { label: state.status } }] })).toThrow('не использует результат')
    const code = generate({ state, items: [finish, { component: 'B24Badge', bind: { label: 'status' } }] }).code!
    expect(code).toContain(':label="play_status"')
    compile(code)
  })

  it('hides an empty text status until its button writes the requested result', () => {
    const status = { component: 'B24Badge', props: { color: 'success' }, bind: { label: 'status' } }
    const finish = { component: 'B24Button', props: { label: 'Подтвердить' }, events: { click: { state: 'status', value: 'Доступ открыт' } } }
    const check = (value: unknown, initial: unknown = '') => checkFeedback([{ component: 'B24Card', slots: { default: [
      { ...finish, events: { click: { state: 'status', value } } }, status
    ] } }], { status: initial }, 'Доступ открыт')
    expect(() => check('Доступ открыт')).not.toThrow()
    expect(() => check(true, false)).toThrow('точным текстом')
    expect(() => check('Готово')).toThrow('точным текстом')
    for (const style of ['hidden', 'opacity-0!']) {
      const hidden = { ...status, props: { class: style } }
      expect(() => checkFeedback([finish, hidden], { status: '' }, 'Доступ открыт')).toThrow('видимыми')
    }
    const card = { type: 'card', items: [{ type: 'column', items: [finish, status] }] }
    expect(checkFeedback([card], { status: '' }, 'Доступ открыт')).toBe('status')
    expect(() => checkFeedback([{ component: 'B24Card', items: [card] }], { status: '' }, 'Доступ открыт')).toThrow('вложенных')
    const nested = { component: 'B24FormField', slots: { default: [{ component: 'B24Card' }] } }
    expect(() => checkFeedback([{ ...card, items: [...card.items, nested] }], { status: '' }, 'Доступ открыт')).toThrow('вложенных')
    expect(() => checkFeedback([finish, status], { status: '' }, 'Доступ открыт')).toThrow('одна карточка')
    const styled = { component: 'B24Card', props: { b24ui: { body: 'hidden' } }, items: [finish, status] }
    expect(() => checkFeedback([styled], { status: '' }, 'Доступ открыт')).toThrow('без b24ui')
    const answer = { message: 'OK', state: { status: '' }, items: [{ component: 'B24Card', items: [finish, status] }] }
    expect(generate(answer).code).not.toContain('v-if=')
    const code = renderPlayAnswer(JSON.stringify(answer), false, api, '', [], true, true, '', 'Доступ открыт').code!
    expect(code).toContain(`v-if="play_status !== ''"`)
    expect(code).toContain(':label="play_status"')
    expect(code).toContain('play_status = &quot;Доступ открыт&quot;')
    compile(code)
  })

  it('does not confuse a secondary click with the primary action', () => {
    expect(() => generate({ message: 'Кнопка сохраняет данные', state: { name: 'Пример' }, items: [
      { component: 'B24Input', models: { modelValue: 'name' } },
      { component: 'B24Button', props: { label: 'Сбросить' }, events: { click: { state: 'name', value: '' } } },
      { component: 'B24Button', props: { label: 'Сохранить' } }
    ] })).toThrow('нет обработчика')
  })

  it('distinguishes a modal trigger from a button in its body', () => {
    expect(() => generate({ message: 'Кнопка сохраняет данные', items: [
      { component: 'B24Modal', items: [{ type: 'button', label: 'Открыть' }], slots: { body: [{ type: 'button', label: 'Сохранить' }] } }
    ] })).toThrow('нет обработчика')
  })

  it('copies a local text value and keeps the card title safely escaped', () => {
    const draft = (from: string) => generate({
      state: { name: '', saved: '', rows: [] },
      items: [{ type: 'card', title: 'Компания "А"', items: [
        { component: 'B24Input', models: { modelValue: 'name' } },
        { component: 'B24Button', props: { label: 'Сохранить' }, disabledWhenEmpty: ['name'], events: { click: { state: 'saved', from } } },
        { component: 'B24Badge', bind: { label: 'saved' } }
      ] }]
    })
    const code = draft('name').code!
    expect(code).toContain('title="Компания &quot;А&quot;"')
    expect(code).toContain('play_saved = String(play_name')
    expect(code).toContain('!play_name.trim()')
    const next = apply(code, { append: [{ component: 'B24Button', props: { label: 'Далее' }, disabledWhenEmpty: ['name'] }] })
    expect(next.match(/!play_name\.trim\(\)/g)).toHaveLength(2)
    compile(next)
    compile(code)
    for (const field of ['missing', 'rows', 'saved', 'name.trim()']) expect(() => draft(field)).toThrow()
  })
})

it('adds only a polite live attribute to an existing status without replacing its binding', () => {
  const code = '<template><B24Badge :label="status" /><B24Button label="Готово" @click="finish" /></template>'
  const op = { op: 'set', component: 'B24Badge', props: { 'aria-live': 'polite' } }
  expect(apply(code, { ops: [op] })).toBe(code.replace('B24Badge', 'B24Badge aria-live="polite"'))
  expect(() => apply(code, { ops: [{ ...op, component: 'B24Button' }] })).toThrow()
  expect(() => apply(code, { ops: [{ ...op, props: { 'aria-live': 'assertive' } }] })).toThrow()
  expect(() => render({ items: [op] })).toThrow()
  expect(() => apply(code.replace('<B24Badge', '<B24Badge label="Другая" /><B24Badge'), { ops: [op] })).toThrow()
  expect(() => apply(code.replace('<template>', '<template><output>').replace('</template>', '</output>'), { ops: [op] })).toThrow()
  for (const attr of ['v-if="status"', ':key="status"', 'v-model:role="role"', 'v-model:aria-live="setting"', 'aria-live="off"', 'aria-live="assertive"', ':aria-live="setting"', 'v-bind="attrs"', 'role="status"', ':role="role"']) {
    expect(() => apply(code.replace('<B24Badge', '<B24Badge ' + attr), { ops: [op] })).toThrow()
    expect(() => apply(code.replace('<template>', '<template><div ' + attr + '>').replace('</template>', '</div></template>'), { ops: [op] })).toThrow()
  }
  expect(() => apply(code.replace(':label="status"', ''), { ops: [op] })).toThrow()
  expect(() => apply(code, { ops: [{ ...op, props: { ...op.props, label: 'Замена' } }] })).toThrow()
  expect(() => apply(code, { ops: [op, { op: 'remove', component: 'B24Button' }] })).toThrow()
  expect(apply(code.replace('<template>', '<template><div role="alert" />'), { ops: [op] })).toContain('aria-live="polite"')
})

it('localizes the empty result of a Russian filtered table without replacing explicit text', () => {
  const table = (header: string, empty?: string) => renderPlayAnswer(JSON.stringify({
    message: 'Список',
    state: { query: '', rows: [] },
    items: [{ component: 'B24Table', props: { columns: [{ accessorKey: 'title', header }], empty }, models: { globalFilter: 'query' }, bind: { data: 'rows' } }]
  }), false, new Map(Object.entries(inventory))).code!
  expect(table('Название')).toContain('empty="Ничего не найдено"')
  expect(table('Название', 'Нет записей')).toContain('empty="Нет записей"')
  expect(table('Name')).not.toContain('Ничего не найдено')
  compile(table('Сделка'))
})
