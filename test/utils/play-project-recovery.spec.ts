import { webcrypto } from 'node:crypto'
import { afterEach, expect, it, vi } from 'vitest'
import { inspectBackup, rememberExport } from '../../playgrounds/repl/src/localBackup'
import { batchFiles } from '../../playgrounds/repl/src/playBatch'
import { refactor } from '../../playgrounds/repl/src/projectRefactor'
import { replayFiles } from '../../playgrounds/repl/src/projectReplay'
import { replayRequest } from '../../playgrounds/repl/src/actionReplay'

const app = `<script setup lang="ts">
import { reactive } from 'vue'
const cart = reactive({ count: 0, info: { name: 'Весна' }, rows: [{ id: 1 }] })
function add() { cart.count++ }
function reset() { cart.count = 0 }
</script>
<template><main>
<section>
  <span>{{ cart.count }}</span>
  <B24Button label="Добавить" @click="add" />
  <B24Button label="Сбросить" @click="reset" />
</section>
<p>{{ cart.count }}</p>
</main></template>`
function move(code: string) {
  const files = { 'App.vue': code }
  const batch = refactor(files, { kind: 'block', name: 'Controls.vue', tag: 'section', index: 1 })
  const next = batchFiles(files, batch, false)
  expect(batchFiles(next, batch, true)).toEqual(files)
  return next
}

it.each(['ref', 'reactive'])('passes nested %s state and keeps both handlers in App', (kind) => {
  const next = move(kind === 'ref' ? app.replaceAll('reactive', 'ref').replaceAll('cart.count++', 'cart.value.count++').replace('cart.count =', 'cart.value.count =') : app)
  expect(next['App.vue']).toContain(':cart="cart"')
  expect(next['App.vue']).toContain('function reset')
  expect(next['Controls.vue']).toContain('rows: { id: number }[]')
  expect(next['Controls.vue']).not.toContain('function add')
  expect(replayFiles(next, 'Добавить', 'Сбросить')).toEqual(next)
  expect(() => replayFiles(next, 'Добавить', 'Нет')).toThrow()
  expect(() => replayFiles({ ...next, 'App.vue': next['App.vue']!.replace('count++', 'count++; run()') }, 'Добавить', 'Сбросить')).toThrow()
})

it.each(['run()', '[1, true]', '{ ...data }', '{ [key]: 1 }', '{ get n() { return 1 } }'])('refuses ambiguous data %s', (value) => {
  expect(() => move(app.replace('[{ id: 1 }]', value))).toThrow()
})

it('retains both assertions and rejects partial steps', () => {
  expect(replayRequest('Проверь кнопки «Добавить»: 1 → «Сбросить»: 0')).toEqual({
    action: 'button', label: 'Добавить', expected: '1', next: { label: 'Сбросить', expected: '0' }
  })
  expect(replayRequest('Проверь кнопки «Добавить»: 1 → «Добавить»: 2')).toBeUndefined()
  expect(replayRequest('Проверь кнопки «Добавить»: 1 → «Сбросить»:')).toBeUndefined()
})

afterEach(() => vi.unstubAllGlobals())
const encode = (files: Record<string, string>) => new TextEncoder().encode(JSON.stringify(['b24-play/1', Object.entries(files)]))
const base = { 'App.vue': '<template><div>Домой</div></template>', 'old.ts': 'export const old = 42' }

it('restores only byte-identical local exports and supports atomic undo', async () => {
  vi.stubGlobal('crypto', webcrypto)
  const store = new Map()
  vi.stubGlobal('localStorage', { getItem: store.get.bind(store), setItem: store.set.bind(store) })
  const next = move(app)
  const bytes = encode(next)
  expect((await inspectBackup(bytes, base)).batch).toBeUndefined()
  store.set('b24-play:local-exports:v1', '{')
  await rememberExport(bytes)
  expect([...store.values()]).toEqual([expect.stringMatching(/^\["[0-9a-f]{64}"\]$/)])
  expect((await inspectBackup(encode({ ...next, 'App.vue': next['App.vue'] + ' ' }), base)).batch).toBeUndefined()
  const { batch } = await inspectBackup(bytes, base)
  expect(batchFiles(base, batch!, false)).toEqual(next)
  expect(batchFiles(next, batch!, true)).toEqual(base)
  expect(() => batchFiles({ ...base, 'old.ts': '' }, batch!, false)).toThrow()
  expect((await inspectBackup(bytes, next)).identical).toBe(true)
  store.clear()
  expect((await inspectBackup(bytes, base)).batch).toBeUndefined()
})

it('keeps unknown input inert without storage and rejects invalid envelopes', async () => {
  vi.stubGlobal('localStorage', undefined)
  const source = { 'App.vue': '<script setup>run()</script>' }
  expect(await inspectBackup(encode(source), base)).toEqual({ preview: source })
  await expect(inspectBackup(encode({ ...source, '../bad.ts': '' }), base)).rejects.toThrow()
})

it('replays nested fields but rejects unknown, structural and mistyped writes', () => {
  const next = move(app.replaceAll('cart.count', 'cart.rows[0].id'))
  expect(replayFiles(next, 'Добавить', 'Сбросить')).toEqual(next)
  for (const path of ['cart.rows.length', 'cart.rows[1].id', 'cart.info.name', 'cart.missing']) {
    expect(() => replayFiles({ ...next, 'App.vue': next['App.vue']!.replace('cart.rows[0].id++', path + '++') }, 'Добавить', 'Сбросить')).toThrow()
  }
})

it('validates reactive.value as an ordinary typed field', () => {
  const next = move(app.replaceAll('count', 'value'))
  expect(replayFiles(next, 'Добавить', 'Сбросить')).toEqual(next)
  expect(() => replayFiles({ ...next, 'App.vue': next['App.vue']!.replace('value = 0', 'value = false') }, 'Добавить', 'Сбросить')).toThrow()
})

it.each(['-1', '0.5', '-2.75'])('accepts a numeric reset to %s', (value) => {
  const next = move(app.replace('count: 0', 'count: -1').replace('count = 0', 'count = ' + value))
  expect(replayFiles(next, 'Добавить', 'Сбросить')).toEqual(next)
})

it('keeps single-button handlers for declared primitive models', () => {
  const files = {
    'App.vue': `<script setup>
import Controls from './Controls.vue'
import { ref } from 'vue'
const count = ref(0)
</script><template><Controls v-model:count="count" /><p>{{ count }}</p></template>`,
    'Controls.vue': `<script setup lang="ts">
const count = defineModel<number>('count', { required: true })
function add() { count.value++ }
</script><template><B24Button label="Добавить" @click="add" /></template>`
  }
  expect(replayFiles(files, 'Добавить')).toEqual(files)
})
