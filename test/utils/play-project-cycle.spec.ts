import { expect, it, vi } from 'vitest'
import * as compiler from 'vue/compiler-sfc'
import { getExamplePlaygroundUrl } from '../../docs/app/utils/playground'
import { confirmationKind, confirmationSource } from '../../docs/shared/playConfirmation'
import { renderFeedbackCard } from '../../docs/server/utils/playAssistant'
import compact from '../../docs/app/components/content/examples/modal/ModalConfirmExample.vue?raw'
import decision from '../../docs/app/components/content/examples/modal/ModalDecisionExample.vue?raw'
import illustrated from '../../docs/app/components/content/examples/modal/ModalIllustratedExample.vue?raw'
import { changeConfirmation } from '../../playgrounds/repl/src/confirmationEdit'
import { replay, replayKind, replayRequest } from '../../playgrounds/repl/src/actionReplay'
import { planTask, projectTask } from '../../playgrounds/repl/src/projectAgent'
import { batchFiles } from '../../playgrounds/repl/src/playBatch'
import { prepareChange } from '../../playgrounds/repl/src/playEditor'

const script = '<script setup lang="ts">\nimport { ref } from "vue"\nimport { rows } from "./data.ts"\nconst show = ref(false)\nfunction reveal() { show.value = true }\n</script>'
const view = '<template><main><section><B24Button @click="reveal" /><p v-if="show">{{ rows[0].name }}</p></section></main></template>'
const files = { 'App.vue': script + view, 'data.ts': 'export const rows = [{ name: "Весна", id: -1 }] as const' }
const run = (prompt: string, source = files) => {
  const task = projectTask(prompt)
  if (!task) throw new Error('Команда')
  return planTask(task, source, new AbortController().signal, () => true, async () => {}, vi.fn())
}

it.each([view + script, script + view])('moves the transitive closure in either SFC order %#', async (app) => {
  const src = { ...files, 'App.vue': app }
  const batch = await run('Вынеси section в List.vue', src)
  const moved = batchFiles(src, batch, false)
  expect(moved['App.vue']).not.toContain('function reveal')
  expect(moved['List.vue']).toContain('function reveal')
  expect(moved['List.vue']).toContain('const show')
  expect(moved['List.vue']).toContain('./data.ts')
  for (const name of ['App.vue', 'List.vue']) expect(compiler.parse(moved[name]!).errors).toEqual([])
  expect(batchFiles(moved, batch, true)).toEqual(src)
  expect(() => batchFiles({ ...moved, 'data.ts': '' }, batch, true)).toThrow()
})

it.each([view.replace('<main>', '<main>{{ show }}').replace('click="reveal"', 'click="reveal(1)"'), view.replace('show', 'sh&#111;w'), view.replace('<section>', '<section v-for="n in rows">'), script.replace('const show', 'const vFocus = {}\nconst show') + view])('refuses ambiguous block %#', async (template) => {
  await expect(run('Выдели section в List.vue', { ...files, 'App.vue': template.startsWith('<script') ? template : script + template })).rejects.toThrow()
})

it('changes literals, keeps types and only appends compatible rows', async () => {
  const text = 'В data.ts замени «Весна» на «Лето»'
  const edited = batchFiles(files, await run(text), false)
  expect(edited['data.ts']).toBe(files['data.ts'].replace('Весна', 'Лето'))
  const add = 'В data.ts добавь в rows {"id":2,"name":"Зима"}'
  expect(batchFiles(files, await run(add), false)['data.ts']).toContain('Зима')
  await expect(run(add.replace('2', 'true'))).rejects.toThrow()
  for (const data of ['const x: "Весна" = "Весна"', 'const x = ["Весна","Весна"]', 'import x from "Весна"', 'const x = { "Весна": 1 }']) {
    await expect(run(text, { ...files, 'data.ts': data })).rejects.toThrow()
  }
  expect(projectTask('В data.ts запусти скрипт')).toBe(false)
})

it.each([compact, decision, illustrated])('keeps the original demo playable after copy changes %#', (code) => {
  expect(getExamplePlaygroundUrl(code)).toContain('/play/#')
  const action = replayRequest('Проверь отмену')!
  const caption = /label: '([^']+)'/.exec(code)![1]
  const after = changeConfirmation(code, 'Замени «' + caption + '» на «Продолжить»')!
  expect(after).toContain('Продолжить')
  expect(prepareChange(compiler, code, { code: after })).toBe(after)
  expect(replayKind(after, action)).toBeTruthy()
  expect(replayKind(after.replace('@confirm=', '@click='), action)).toBeFalsy()
  for (const original of [code, code.replaceAll('B24Modal', 'b24-modal').replace(':confirm=', 'v-bind:confirm=')]) {
    expect(() => prepareChange(compiler, original, { code: original.replace('@confirm=', '@click=') })).toThrow()
  }
})

const fields = { title: 'Удалить?', label: 'Да', trigger: 'Открыть', description: 'Это навсегда', first: 'Файлы', second: 'Данные', risk: 'Потеря', alternative: 'Копировать' }
it('routes confirmation separately from promotional and composite screens', () => {
  expect(confirmationKind('Создай промо B24PromoModal с предупреждением')).toBeUndefined()
  expect(confirmationKind('Создай форму с предупреждением')).toBeUndefined()
  expect(confirmationKind('Собери подтверждение удаления')).toBe('compact')
  expect(confirmationKind('Собери предупреждение с блоком риска')).toBe('decision')
  expect(confirmationKind('Создай иллюстрированное подтверждение')).toBe('illustrated')
  expect(() => confirmationSource('compact', { ...fields, label: '{{ bad }}' }, true)).toThrow()
  for (const kind of ['compact', 'decision', 'illustrated'] as const) {
    const source = confirmationSource(kind, fields, true)
    expect(replayKind(confirmationSource(kind, { ...fields, description: 'warning: true' }, false), replayRequest('Проверь отмену')!)).toBe('generated')
    expect(source.includes('actions:')).toBe(kind !== 'compact')
    expect(source.includes('B24PageFeature')).toBe(kind === 'illustrated')
    expect(source).toContain('warning: true')
    expect(source).toContain('Отмена')
    expect(source).not.toContain('@cancel')
    expect(replayKind(source, replayRequest('Проверь подтверждение')!)).toBe('generated')
  }
})

it('replays generated cards and rejects an unrecognised program before compilation', async () => {
  const card = renderFeedbackCard({ title: 'Форма', body: ['Текст'], action: 'Показать', result: 'Весна' })
  const request = replayRequest('Проверь кнопку «Показать»: Весна')!
  expect(replayKind(card.code, request)).toBe('card')
  const compile = vi.fn()
  await expect(replay(card.code.replace('done = true', 'other()'), request, compile, new AbortController().signal)).rejects.toThrow()
  expect(compile).not.toHaveBeenCalled()
})

it('parses typed confirmation bindings and preserves arbitrary expressions', () => {
  const before = '<script setup lang="ts">const props = { label: "Да" }</script><template><B24Modal :confirm="props as any" title="Было" /></template>'
  const code = before.replace('Было', 'Стало')
  expect(prepareChange(compiler, before, { code })).toBe(code)
  expect(() => prepareChange(compiler, before, { code: code.replace('props as any', 'other') })).toThrow()
  expect(confirmationKind('Создай новую форму с предупреждением')).toBeUndefined()
  const card = renderFeedbackCard({ title: 'A & B', body: ['Текст'], action: 'Показать "А"', result: 'Весна' })
  expect(replayKind(card.code, replayRequest('Проверь кнопку «Показать "А"»: Весна')!)).toBe('card')
})
