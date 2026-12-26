import { afterEach, expect, it, vi } from 'vitest'
import { projectZip } from '../../docs/app/utils/playZip'
import { batchFiles, possibleSecret } from '../../playgrounds/repl/src/playBatch'
import { planTask, projectTask } from '../../playgrounds/repl/src/projectAgent'
import { planFiles } from '../../playgrounds/repl/src/projectOperations'

const app = '<script setup lang="ts">import Card from "./Card.vue"\nconst note = "./Card.vue"</script><template><Card /></template>'
const files = { 'App.vue': app, 'Card.vue': '<template><div>Пример</div></template>', 'index.ts': 'export {default} from "./Card.vue"' }
const component = '<template><B24Button label="Готово" /></template>'
const task = { kind: 'component', name: 'Banner.vue', description: 'Кнопка Готово' } as const
const signal = new AbortController().signal

afterEach(() => vi.unstubAllGlobals())

it('renames only actual paths and reverses all changes atomically', () => {
  const action = planFiles(files, { kind: 'rename', name: 'Card.vue', to: 'Box.vue' })
  const next = batchFiles(files, action, false)
  expect(next['App.vue']).toContain(`from './Box.vue'`)
  expect(next['App.vue']).toContain('note = "./Card.vue"')
  expect(next['index.ts']).toContain('./Box.vue')
  expect(next['Box.vue']).toBe(files['Card.vue'])
  expect(batchFiles(next, action, true)).toEqual(files)
  expect(() => batchFiles({ ...next, 'index.ts': '' }, action, true)).toThrow()
})

it('restores a removed empty source and exports a ZIP with project entries', () => {
  const old = { ...files, 'empty.ts': '' }
  const action = planFiles(old, { kind: 'remove', name: 'empty.ts' })
  expect(batchFiles(old, action, false)).toEqual(files)
  expect(batchFiles(files, action, true)).toEqual(old)
  expect([...projectZip(files).slice(0, 4)]).toEqual([80, 75, 3, 4])
})

it.each(['App.vue', 'Card.vue', 'missing.ts'])('prevents removing %s', (name) => {
  expect(() => planFiles(files, { kind: 'remove', name })).toThrow()
})
it.each(['app.vue', 'CON.ts', 'A.js', '../A.vue', 'a/b.ts', 'Card.vue'])('rejects creation of %s', (name) => {
  expect(() => planFiles(files, { kind: 'create', name })).toThrow()
})
it('rejects bad dependencies, conflicting names, extension changes and excess files', () => {
  expect(() => planFiles(files, { kind: 'create', name: 'link.ts', source: 'import "./no.ts"' })).toThrow()
  expect(() => planFiles(files, { kind: 'rename', name: 'Card.vue', to: 'App.vue' })).toThrow()
  expect(() => planFiles(files, { kind: 'rename', name: 'Card.vue', to: 'other.ts' })).toThrow()
  const full = { ...files, 'a.ts': '', 'b.ts': '', 'c.ts': '', 'd.ts': '', 'e.ts': '' }
  expect(() => planFiles(full, { kind: 'create', name: 'extra.ts' })).toThrow()
  expect(planFiles(full, { kind: 'rename', name: 'e.ts', to: 'extra.ts' }).edits).toHaveLength(2)
})
it('separates file instructions from existing edits and private requests', () => {
  expect(projectTask('Создай Banner.vue: Кнопка Готово')).toEqual(task)
  expect(projectTask('Удали файл index.ts')).toEqual({ name: 'index.ts', kind: 'remove' })
  expect(projectTask('Переименуй Card.vue в Box.vue')).toMatchObject({ kind: 'rename', to: 'Box.vue' })
  expect(projectTask('В Card.vue замени текст')).toBeUndefined()
  expect(projectTask('Создай Banner.vue: без AI')).toBe(false)
  expect(projectTask('Создай ../Box.vue')).toBe(false)
  expect(possibleSecret('token=secret')).toBe(true)
})

it('generates only the requested file and retries once without exposing private siblings or diagnostics', async () => {
  const fetch = vi.fn(async () => Response.json({ code: component }))
  vi.stubGlobal('fetch', fetch)
  const validate = vi.fn().mockRejectedValueOnce(new Error('private stack')).mockResolvedValue(undefined)
  const batch = await planTask(task, files, signal, () => true, validate, vi.fn())
  expect(fetch).toHaveBeenCalledTimes(2)
  expect(JSON.stringify(fetch.mock.calls)).not.toMatch(/Card.vue|Banner.vue|private stack|Пример/)
  const next = batchFiles(files, batch, false)
  expect(next['Banner.vue']).toBe(component)
  expect(next['App.vue']).toContain('./Banner.vue')
  expect(next['App.vue']).toContain(batch.marker)
  expect(batchFiles(next, batch, true)).toEqual(files)
})

it('does not write when stale or send secrets, and never lets AI import an unrelated file', async () => {
  const fetch = vi.fn(async () => Response.json({ code: '<script setup>import "./index.ts"</script>' + component }))
  vi.stubGlobal('fetch', fetch)
  await expect(planTask(task, files, signal, () => false, vi.fn(), vi.fn())).rejects.toThrow()
  await expect(planTask({ ...task, description: 'token=private' }, files, signal, () => true, vi.fn(), vi.fn())).rejects.toThrow()
  expect(fetch).not.toHaveBeenCalled()
  const validate = vi.fn()
  await expect(planTask(task, files, signal, () => true, validate, vi.fn())).rejects.toThrow()
  expect(fetch).toHaveBeenCalledTimes(2)
  expect(validate).not.toHaveBeenCalled()
})

it('rejects unchanged names before deleting anything, but supports a case-only rename', () => {
  expect(() => planFiles(files, { kind: 'rename', name: 'index.ts', to: 'index.ts' })).toThrow(/другое имя/)
  const batch = planFiles(files, { kind: 'rename', name: 'index.ts', to: 'Index.ts' })
  expect(batchFiles(files, batch, false)['Index.ts']).toBe(files['index.ts'])
})
it('keeps normal edits and an explicit privacy request separate from file generation', () => {
  expect(projectTask('Добавь кнопку в App.vue')).toBeUndefined()
  expect(projectTask('Создай Banner.vue: уведомление, не посылай описание модели')).toBe(false)
  expect(projectTask('Создай Summary.vue: кнопка Сократи выделенный текст в тулбаре редактора')).toMatchObject({ kind: 'component', name: 'Summary.vue' })
})
it('limits render repair to one request and rejects imports of the entry point', async () => {
  const fetch = vi.fn(async () => Response.json({ code: '<script setup>import "./App.vue"</script>' + component }))
  vi.stubGlobal('fetch', fetch)
  const verify = vi.fn()
  await expect(planTask(task, files, signal, () => true, verify, vi.fn(), true)).rejects.toThrow()
  expect(verify).not.toHaveBeenCalled()
  expect(fetch).toHaveBeenCalledTimes(1)
})
