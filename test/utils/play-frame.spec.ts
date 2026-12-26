import { expect, it } from 'vitest'
import * as compiler from 'vue/compiler-sfc'
import { compareReference, describeMeasurement, observations } from '../../playgrounds/repl/src/playMeasure'
import { targets } from '../../playgrounds/repl/src/playTarget'
import { prepareChange, proposeName } from '../../playgrounds/repl/src/playEditor'
import { playRequest, renderFeedbackCard, renderPlayAnswer } from '../../docs/server/utils/playAssistant'
import { auditFix } from '../../docs/server/utils/playWorkflow'
import { cardFeedback, lostForeground, readFrame, referenceBounds } from '../../docs/server/utils/playFrame'

const meta = { props: [], emits: [], slots: [] }
const api = new Map(['B24Input', 'B24Textarea', 'B24Button', 'B24Icon'].map(key => [key, meta]))
function change(code: string, op: object) {
  const raw = JSON.stringify({ message: 'Изменить', ops: [{ index: 0, ...op }] })
  return prepareChange(compiler, code, renderPlayAnswer(raw, false, api, code))
}

it('preserves field bindings when converting and declines incompatible controls', () => {
  const code = '<template><B24Input v-model="name" @blur="check" placeholder="Текст" /></template>'
  const op = { op: 'convert', component: 'B24Input', to: { component: 'B24Textarea' } }
  const next = change(code, op)
  expect(next).toBe(code.replace('B24Input', 'B24Textarea'))
  expect(change(next, { op: 'convert', component: 'B24Textarea', to: { component: 'B24Input' } })).toBe(code)
  expect(() => change(code.replace('v-model', 'type="password" v-model'), op)).toThrow()
  expect(() => change(code, { ...op, to: { component: 'B24Button' } })).toThrow()
})

it('adapts literal icon size without replacing its color or dynamic size', () => {
  const code = '<template><B24Icon :size="256" class="mx-auto text-red-500 size-64" /></template>'
  const op = { op: 'adapt', component: 'B24Icon' }
  const next = change(code, op)
  expect(next).toContain('mx-auto text-red-500 size-20 md:size-32 max-w-full')
  expect(next).not.toContain('256')
  expect(() => change(code.replace('256', 'mySize'), op)).toThrow()
  expect(change('<template><B24Button label="OK" /></template>', { op: 'adapt', component: 'B24Button' })).toContain('w-full sm:w-auto')
})

it('accepts only bounded flags for a known revision, never labels or frame commands', () => {
  const code = '<template><B24Button label="private" /></template>'
  const choices = targets(compiler.parse(code))
  const id = choices[0]!.id
  const sample = observations([1, [[id, 1, 0, 1, 0]]], choices, 390, 800)
  expect(sample).toEqual({ width: 390, height: 800, overflow: true, rows: ['B24Button#0 overflow,checkName'] })
  expect(playRequest({ code, prompt: 'UX', sample })).toBeDefined()
  expect(playRequest({ code, prompt: 'UX', sample: { ...sample, rows: ['private'] } })).toBeUndefined()
  expect(observations([0, [['old', 1, 0, 0, 1]]], choices, 400, 700)).toBeUndefined()
  expect(observations([0, [[id, 'private', 0, 0, 1]]], choices, 400, 700)).toBeUndefined()
})

it('rejects malformed observations from the reader', () => {
  expect(() => readFrame('{"regions":[{"box":[1,2,3,99999]}]}')).toThrow()
  expect(() => readFrame('{"regions":[]}')).toThrow()
})

it('disallows mixed conversions because indices would shift', () => {
  const code = '<template><B24Input/><B24Input/><B24Input/></template>'
  const op = { op: 'convert' as const, component: 'B24Input', to: { component: 'B24Textarea' } }
  expect(() => prepareChange(compiler, code, { ops: [{ ...op, index: 0 }, { ...op, index: 1 }] })).toThrow('отдельной операцией')
})

it('prioritizes a late covered control over eight weaker hints', () => {
  const choices = targets(compiler.parse('<template>' + '<B24Button/>'.repeat(9) + '</template>'))
  const nodes = choices.map(({ id }, i) => [id, 0, Number(i === 8), 1, 0])
  expect(observations([0, nodes], choices, 390, 800)?.rows[0]).toContain('B24Button#8 covered')
  expect(() => readFrame('{"regions":[{"role":"a","box":[900,1,200,200]}]}')).toThrow()
})

it('moves literal promo actions into their slot, preserving the trigger and toast', () => {
  const code = `<script setup>const toast = useToast()</script>
<template><B24PromoModal v-model:open="open" title="План" primary-label="Задачи" secondary-label="Позже" @primary="toast.add({ title: 'Проверка' })"><B24Button label="Открыть" /></B24PromoModal></template>`
  const api = new Map([['B24PromoModal', { ...meta, slots: [{ name: 'actions' }] }]])
  const operation = (op: string) => renderPlayAnswer(JSON.stringify({ message: 'Действия', ops: [{ op, component: 'B24PromoModal', index: 0 }] }), false, api, code)
  const fix = (source: string) => prepareChange(compiler, source, operation('promoActions'))
  const next = fix(code)
  expect(next).toContain('v-model:open="open"')
  expect(next).toContain('<B24Button label="Открыть" />')
  expect(next).toContain('#actions="{ close }"')
  expect(next).toContain('label="Задачи"')
  expect(next).toContain('label="Позже"')
  expect(next).toContain('toast.add({ title: \'Проверка\' }); close()')
  expect(next).not.toMatch(/primary-label|secondary-label|@primary/)
  const adapted = prepareChange(compiler, next, operation('adapt'))
  expect(adapted).toContain('character: \'w-24 md:w-64\'')
  expect(compiler.compileScript(compiler.parse(adapted).descriptor, { id: 'promo', inlineTemplate: true }).content).toContain('Проверка')
  expect(fix(prepareChange(compiler, code, operation('adapt')))).toBe(adapted)
  expect(() => fix(code.replace('<B24Button', '<B24Button @click="toast.add = custom"'))).toThrow()
  expect(() => fix(code.replace('<B24Button', '<B24Button @click="custom()"'))).toThrow()
  expect(() => fix(code.replace('<B24Button', '<button onclick="custom()"'))).toThrow()
  expect(() => fix(code.replace('const toast', '// const toast'))).toThrow()
  expect(() => fix(code.replace('const toast', 'const useToast = custom; const toast'))).toThrow()
  expect(() => fix(code.replace('</script>', '; toast.add = custom</script>'))).toThrow()
  expect(() => fix(code.replace('<template>', '<template><div v-for="toast in rows">').replace('</template>', '</div></template>'))).toThrow()
  const custom = code.replace('<B24Button', '<template #character><B24Icon :size="256" /></template><B24Button')
  expect(() => prepareChange(compiler, custom, operation('adapt'))).toThrow('character')
  expect(() => prepareChange(compiler, custom.replace('#character', '#[name]'), operation('adapt'))).toThrow('character')
  expect(() => fix(next)).toThrow()
  expect(() => fix(code.replace('toast.add', 'unknown'))).toThrow()
  expect(() => fix(code.replace('primary-label', ':primary-label'))).toThrow()
  expect(() => fix(code.replace('Проверка', 'X&#39;); foo()'))).toThrow()
  expect(() => fix(code.replace('title="План"', ':actions="actions"'))).toThrow()
  expect(() => prepareChange(compiler, adapted, operation('adapt'))).toThrow()
})

it('limits visual feedback to measured elements and explicitly reports unavailable geometry', () => {
  expect(describeMeasurement(undefined)).toContain('проверьте вручную')
  const sample = { width: 320, height: 700, overflow: false, rows: ['B24Button#2 covered', 'B24Input#1 focus'] }
  expect(describeMeasurement(sample)).toContain('320×700')
  expect(describeMeasurement(sample)).toContain('B24Button#2 covered')
  expect(describeMeasurement(sample)).not.toContain('B24Input')
  expect(describeMeasurement({ ...sample, rows: [] })).toContain('отдельной проверки')
})

it('keeps intact textless frames and usable labels after partial recognition', () => {
  const region = { role: 'Карточка', box: [0, 0, 200, 200] }
  const frame = (regions: unknown[]) => readFrame(JSON.stringify({ regions }))
  for (const role of ['Фоновая область', 'Задний фон', 'Фон—страницы', 'Background']) {
    expect(lostForeground(frame([{ ...region, role, text: 'Портал' }, null]))).toBe(true)
  }
  expect(lostForeground(frame([region]))).toBe(false)
  expect(lostForeground(frame([region, null]))).toBe(true)
  expect(lostForeground(frame([{ ...region, role: 'График', appearance: 'Шесть синих столбцов' }, null]))).toBe(false)
  expect(lostForeground(frame([{ ...region, text: 'Компания' }, null]))).toBe(false)
})

it('compares one matched region using only normalized geometry', () => {
  const frame = readFrame(JSON.stringify({ regions: [{ role: 'карточка', text: 'private', box: [100, 100, 800, 500] }] }))
  const bounds = referenceBounds(frame)
  expect(bounds).toEqual({ kind: 'B24Card', box: [100, 100, 800, 500] })
  expect(referenceBounds({ ...frame, missing: 1 })).toBeUndefined()
  expect(referenceBounds({ ...frame, regions: [...frame.regions, ...frame.regions] })).toBeUndefined()
  const choices = targets(compiler.parse('<template><B24Card /></template>'))
  const id = choices[0]!.id
  const measure = (regions: unknown[]) => observations([0, [[id, 0, 0, 0, 0]], regions], choices, 1100, 700)
  const region = [id, 20, 100, 960, 500]
  expect(compareReference(bounds, measure([region]))).toContain('2% / 10% / 96% / 50%')
  const sized = referenceBounds({ ...frame, dimensions: { width: 1100, height: 700 } })
  expect(compareReference(sized, measure([region]))).toContain('левее на 88 px, шире на 176 px')
  expect(compareReference(sized, measure([[id, 100, 150, 800, 400]]))).toContain('ниже на 35 px, меньше по высоте на 70 px')
  expect(compareReference(sized, measure([[id, 101, 100, 800, 500]]))).toContain('Содержимое не сравнивалось')
  const shifted = measure([[id, 102, 100, 802, 500]])
  expect(compareReference(sized, shifted)).toContain('правее на 2.2 px')
  expect(compareReference(sized, shifted)).toContain('правая граница правее на 4.4 px')
  expect(compareReference({ ...sized, width: 1000 }, { ...shifted, width: 1000 })).toContain('правая граница правее на 4 px')
  expect(compareReference({ ...sized, width: 390 }, measure([region]))).toContain('того же размера')
  expect(compareReference({ ...sized, width: 'private' }, measure([region]))).not.toMatch(/private|px/)
  expect(compareReference(bounds, measure([region, region]))).toContain('Не удалось')
  for (const wrong of [['old', 0, 1, 12, 19], [id, 0, 1, 'private', 100], [id, 600, 0, 500, 100]]) {
    expect(measure([wrong])).toMatchObject({ overflow: false })
    expect(measure([wrong])?.regions).toBeUndefined()
  }
})

it('only offers an additive name on one unlabelled control', () => {
  const fix = { component: 'B24Input', index: 0, name: 'Поиск' }
  expect(auditFix(fix)).toEqual(fix)
  const code = '<template><B24Input v-model="query" @input="search" /></template>'
  expect(proposeName(compiler, code, fix)).toBe(code.replace(' v-model', ' aria-label="Поиск" v-model'))
  for (const other of [{ ...fix, component: 'B24Modal' }, { ...fix, index: -1 }, { ...fix, name: 'A\u202EB' }, { ...fix, name: '" @click="x' }]) {
    expect(auditFix(other)).toBeUndefined()
    expect(proposeName(compiler, code, other)).toBeUndefined()
  }
  for (const source of ['<B24Input aria-label="A"/>', '<B24FormField label="A"><B24Input /></B24FormField>', '<B24Input v-bind="attrs" />', '<b24-form-field label="A"><b24-input /></b24-form-field>', '<B24Table><template #cell><B24Input /></template></B24Table>']) {
    expect(proposeName(compiler, '<template>' + source + '</template>', fix)).toBeUndefined()
  }
})

it('keeps the existing FormField name during follow-up and review, allowing explicit requests', () => {
  const code = '<template><B24FormField label="Название" required><B24Input /></B24FormField></template>'
  const result = { ops: [{ op: 'set' as const, component: 'B24Input', attributes: { 'aria-label': 'aria-label="Фирма"' } }] }
  expect(() => prepareChange(compiler, code, result, undefined, undefined, true)).toThrow('существующую подпись')
  expect(() => prepareChange(compiler, code, result, undefined, '')).toThrow('существующую подпись')
  expect(prepareChange(compiler, code, result)).toContain('aria-label="Фирма"')
  expect(prepareChange(compiler, '<template><B24Input /></template>', result, undefined, undefined, true)).toContain('aria-label="Фирма"')
})

it('only offers the action for one complete, ordered card with an explicit result', () => {
  const prompt = 'Собери карточку. После нажатия должно появиться «Проверено».'
  const regions = ['карточка', 'заголовок', 'текст', 'кнопка'].map((role, i) => ({
    role, text: ['', 'Акт', 'Номер 123', 'Проверить'][i], box: i ? [20, i * 150, 450, 120] : [0, 0, 800, 700]
  }))
  const frame = readFrame(JSON.stringify({ regions }))
  expect(cardFeedback(frame, prompt)).toEqual({ title: 'Акт', body: ['Номер 123'], action: 'Проверить', result: 'Проверено' })
  expect(cardFeedback(frame, 'Собери экран')).toBeUndefined()
  expect(cardFeedback(frame, 'Добавь ссылку на условия. По клику покажи «Готово».')).toBeUndefined()
  expect(cardFeedback(frame, 'Собери экран. Сохрани кнопку и добавь поле. По клику покажи «Готово».')).toBeUndefined()
  expect(cardFeedback(frame, 'Собери интерфейс по кадру через B24Card. Сохрани текст, положение, размеры и кнопку. По клику покажи «Готово».')?.result).toBe('Готово')
  expect(cardFeedback({ ...frame, uncertain: 'Возможно, есть ещё ссылка' }, prompt)).toBeUndefined()
  expect(cardFeedback({ ...frame, missing: 1 }, prompt)).toBeUndefined()
  for (const extra of ['иконка', 'поле', 'кнопка', 'карточка']) {
    expect(cardFeedback(readFrame(JSON.stringify({ regions: [...regions, { ...regions[3], role: extra }] })), prompt)).toBeUndefined()
  }
  expect(cardFeedback(readFrame(JSON.stringify({ regions: [...regions.slice(0, 3), { ...regions[3], box: [0, 900, 100, 50] }] })), prompt)).toBeUndefined()
  const noBox = readFrame(JSON.stringify({ regions: regions.slice(1) }))
  expect(cardFeedback(noBox, prompt)).toBeUndefined()
  expect(cardFeedback(noBox, prompt, true)?.result).toBe('Проверено')
  expect(cardFeedback(noBox, 'Собери экран. По клику покажи «B24Card».', true)).toBeUndefined()
  expect(cardFeedback({ ...noBox, uncertain: 'Подписи' }, prompt, true)).toBeUndefined()
  expect(cardFeedback(readFrame(JSON.stringify({ regions: [...regions, regions[0]] })), prompt, true)).toBeUndefined()
  expect(cardFeedback(readFrame(JSON.stringify({ regions: [...regions, regions[3]] })), prompt, true)).toBeUndefined()
  const shifted = (x: number) => readFrame(JSON.stringify({ regions: [{ ...regions[0], box: [x, 0, 800, 700] }, ...regions.slice(1)] }))
  expect(cardFeedback(shifted(30), prompt)).toBeUndefined()
  expect(cardFeedback(shifted(30), prompt, true)?.result).toBe('Проверено')
  expect(cardFeedback(shifted(31), prompt, true)).toBeUndefined()
  const text = '<img src=x> {{example}} " :title="extra'
  const { code } = renderFeedbackCard({ title: text, body: [text], action: text, result: text })
  const { descriptor } = compiler.parse(code)
  const template = compiler.compileTemplate({ id: 'check', source: descriptor.template!.content, filename: 'App.vue' })
  expect(template.errors).toEqual([])
  expect(template.code).not.toContain('_ctx.example')
  expect(code).not.toContain('<img')
  expect(code).not.toContain(':title="extra')
})
