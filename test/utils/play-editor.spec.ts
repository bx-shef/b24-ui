import { describe, expect, it } from 'vitest'
import { targets } from '../../playgrounds/repl/src/playTarget'
import * as compiler from 'vue/compiler-sfc'
import { difference, playOffer, prepareChange, renameHeading } from '../../playgrounds/repl/src/playEditor'
import { renderPlayAnswer } from '../../docs/server/utils/playAssistant'

const original = `<script setup lang="ts">
const toast = useToast()
</script>
<template>
  <B24PromoModal title="Итоги" @primary="toast.add({ title: 'OK' })">
    <B24Button label="Показать" color="air-primary" />
  </B24PromoModal>
</template>
<style scoped>.hint { color: red }</style>`
const rename = { component: 'B24Button', field: 'label', from: 'Показать', value: 'Посмотреть' }

describe('Play editor', () => {
  it('preserves all bytes outside the attribute and supports successive edits', () => {
    const first = prepareChange(compiler, original, { changes: [rename] })
    expect(first).toBe(original.replace('Показать', 'Посмотреть'))
    expect(difference(original, first)).not.toContain('useToast')
    const next = prepareChange(compiler, first, { changes: [
      { ...rename, field: 'color', from: 'air-primary', value: 'success' },
      { ...rename, field: 'pulse', from: '', value: 'on' }
    ] })
    expect(next).toContain('air-primary-success')
    expect(next).toContain('motion-safe:animate-pulse')
    expect(next).toContain('Посмотреть')
  })

  it('adds a modal with a local close button without replacing script or styles', () => {
    const response = renderPlayAnswer(JSON.stringify({ message: 'OK', append: [
      { type: 'modal', label: 'Открыть', items: [{ type: 'button', label: 'Закрыть', close: true }] }
    ] }))
    const next = prepareChange(compiler, original, response)
    expect(next).toContain('@click="close()"')
    expect(next).toContain('useToast()')
    expect(next).toContain('<style scoped>')
    expect(next).toContain('B24PromoModal')
    expect(next).not.toContain('open1')
  })

  it('selects one of two buttons, removes pulse and appends inside empty templates', () => {
    const code = '<template><B24Button label="A"/><B24Button label="B"/></template>'
    const pulse = { ...rename, target: 'B', field: 'pulse', from: '', value: 'on' }
    const after = prepareChange(compiler, code, { changes: [pulse] })
    expect(after).toContain('<B24Button label="A"/><B24Button class="motion-safe:animate-pulse" label="B"/>')
    expect(prepareChange(compiler, after, { changes: [{ ...pulse, value: 'off' }] })).not.toContain('pulse')
    const added = prepareChange(compiler, '<template />', { append: '<B24Button />' })
    expect(compiler.parse(added).descriptor.template?.content).toContain('<B24Button />')
  })

  it('rejects ambiguous, executable or invalid changes', () => {
    const update = (code: string, fields = {}) => prepareChange(compiler, code, { changes: [{ ...rename, ...fields }] })
    expect(() => update(original.replace('</B24PromoModal>', '<B24Button label="Показать" /></B24PromoModal>'))).toThrow()
    expect(() => update(original.replace('label=', ':label='), { from: '' })).toThrow()
    expect(() => update(original, { field: '@click' })).toThrow()
    expect(() => update(original, { value: '{{fetch()}}' })).toThrow()
    expect(update(original, { value: '" @click="fetch()' })).toContain('label="&quot; @click=&quot;fetch()"')
    expect(() => prepareChange(compiler, original, { code: '<template><div></template>' })).toThrow()
    expect(() => prepareChange(compiler, original, { code: '<template>{{ a + }}</template>' })).toThrow()
    expect(() => renderPlayAnswer(JSON.stringify({ message: 'OK', append: [], items: [] }))).toThrow()
  })
})

it('selects a single concrete offer inside an explanation', () => {
  const text = 'Предлагаю заменить тег иконки на: <B24Icon class="size-20 md:size-32" />'
  expect(playOffer('Иконка не помещается. ' + text + '. Другой текст.')).toBe(text)
  expect(playOffer('~~~\n' + text + '\n~~~')).toBeUndefined()
  expect(playOffer('Не предлагаю добавить кнопку.')).toBeUndefined()
  expect(playOffer('Предлагаю сделать знак красным или синим.')).toBeUndefined()
  expect(playOffer(text + '. Могу изменить цвет.')).toBeUndefined()
  expect(playOffer('```vue\n<template />\n```\n' + text)).toBe(text)
  expect(playOffer('```\n' + text + '\n```')).toBeUndefined()
})

it('clears only a literal icon size when switching to responsive classes', () => {
  const before = '<template><B24Icon :size="256" name="i-bx24-outline-circle-check" class="text-danger" /><B24Button size="sm" /></template>'
  const api = new Map([['B24Icon', { props: [{ name: 'size', type: 'string | number' }], emits: [], slots: [] }]])
  const props = { size: '', class: 'block mx-auto size-20 md:size-32 text-(--ui-color-accent-main-alert)' }
  const response = renderPlayAnswer(JSON.stringify({ message: 'Уменьшить', ops: [{ op: 'set', component: 'B24Icon', props }] }), false, api, before)
  const after = prepareChange(compiler, before, response)
  expect(after).not.toContain('size=""')
  expect(after).not.toContain(':size=')
  expect(after).toContain('md:size-32')
  expect(after).toContain('<B24Button size="sm" />')
  expect(() => prepareChange(compiler, before.replace(':size', 'si-ze'), response)).toThrow()
  expect(() => prepareChange(compiler, before.replace('256', 'settings.size'), response)).toThrow()
})

describe('Play selection', () => {
  const code = '<template><B24Button label="OK" /><div><B24Button label="OK" /></div></template>'
  const second = targets(compiler.parse(code))[1]!
  const op = { op: 'set' as const, component: 'B24Button', attributes: { label: 'label="Да"' } }
  it('scopes a single edit to a source node, including duplicate labels', () => {
    expect(second.index).toBe(1)
    const expected = code.replace('"OK" /></div>', '"Да" /></div>')
    expect(prepareChange(compiler, code, { ops: [op] }, second)).toBe(expected)
    expect(prepareChange(compiler, code, { changes: [{ ...rename, from: 'OK', value: 'Да' }] }, second)).toBe(expected)
    expect(targets(compiler.parse('<template><div v-for="x in xs"><B24Button /></div></template>'))[0]?.repeated).toBe(true)
  })
  it('versions equal offsets and recognizes repeated slot content and kebab case', () => {
    expect(targets(compiler.parse(code.replaceAll('OK', 'Да')))[1]!.id).not.toBe(second.id)
    const implicit = '<template><DoubleRender><B24Input /></DoubleRender></template>'
    expect(targets(compiler.parse(implicit))[0]?.repeated).toBe(true)
    const slot = '<template><B24Table><template #name-cell><b24-button /></template></B24Table></template>'
    expect(targets(compiler.parse(slot))[1]).toMatchObject({ repeated: true, component: 'B24Button' })
  })
  it('rejects stale offsets, contradictory targets, extra edits and replacement', () => {
    expect(() => prepareChange(compiler, ' ' + code, { ops: [op] }, second)).toThrow()
    for (const result of [{ ops: [{ ...op, index: 0 }] }, { ops: [{ ...op, target: 'Отмена' }] }, { ops: [op, op] }, { code }]) {
      expect(() => prepareChange(compiler, code, result, second)).toThrow()
    }
  })
})

it('edits only one plain native heading from an explicit request', () => {
  const request = 'Измени только заголовок «Отчёты» на «Отчёты & <итоги>».'
  const source = '<template><div><h1 class="title">Отчёты</h1><p>Отчёты</p></div></template><!-- вручную -->'
  const updated = renameHeading(compiler, source, request)
  expect(updated).toBe(source.replace('Отчёты', 'Отчёты &amp; &lt;итоги&gt;'))
  expect(renameHeading(compiler, source, 'Как изменить заголовок?')).toBeUndefined()
  expect(renameHeading(compiler, source.replace('Отчёты', '{{ title }}'), request)).toBeUndefined()
  expect(() => renameHeading(compiler, source.replace('<div>', '<div v-for="x in items">'), request)).toThrow()
  expect(() => renameHeading(compiler, source.replace('<p>Отчёты</p>', '<h2>Отчёты</h2>'), request)).toThrow()
  expect(() => renameHeading(compiler, source, request.replace('<итоги>', '{{ fn() }}'))).toThrow()
  const multiline = source.replace('Отчёты', '\n  Отчёты\n').replace('<p>', '<p title="Отчёты">')
  expect(renameHeading(compiler, multiline, request)).toBe(multiline.replace('Отчёты', 'Отчёты &amp; &lt;итоги&gt;'))
  expect(() => renameHeading(compiler, multiline.replace('</div>', '<h2>Отчёты</h2></div>'), request)).toThrow()
  expect(() => renameHeading(compiler, source.replace('</div>', '<B24Card title="Отчёты" /></div>'), request)).toThrow()
  expect(() => renameHeading(compiler, source, request.replace(' & <итоги>', ''))).toThrow()
})

it('limits an audited button name to one static target without a name override', () => {
  const before = '<template><B24Button label="Удалить" /></template>'
  const buttonName = { label: 'Удалить', value: 'Удалить "A" & <B>' }
  expect(prepareChange(compiler, before, { buttonName })).toContain('aria-label="Удалить &quot;A&quot; &amp; &lt;B&gt;"')
  for (const attr of ['v-model:label="text"', 'v-model:aria-label="name"', 'v-model:aria-labelledby="id"', 'aria-labelledby="id"', 'aria-label="Другое"', ':aria-label="name"', 'v-for="i in items"', 'v-bind="attrs"']) {
    expect(() => prepareChange(compiler, before.replace('label=', attr + ' label='), { buttonName })).toThrow()
  }
  for (const source of [
    '<template><div v-pre><B24Button label="Удалить" /></div></template>',
    '<template><B24Table><template #actions-cell="{ row }"><B24Button label="Удалить" /></template></B24Table></template>'
  ]) expect(() => prepareChange(compiler, source, { buttonName })).toThrow()
  expect(() => prepareChange(compiler, before, { buttonName, code: before })).toThrow()
  expect(() => prepareChange(compiler, before, { buttonName: { ...buttonName, value: 'Открыть' } })).toThrow()
})
