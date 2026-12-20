import { expect, it } from 'vitest'
import * as compiler from 'vue/compiler-sfc'
import { observations } from '../../playgrounds/repl/src/playMeasure'
import { targets } from '../../playgrounds/repl/src/playTarget'
import { prepareChange } from '../../playgrounds/repl/src/playEditor'
import { playRequest, renderPlayAnswer } from '../../docs/server/utils/playAssistant'
import { readFrame } from '../../docs/server/utils/playFrame'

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
