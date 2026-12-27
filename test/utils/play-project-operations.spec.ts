import { expect, it } from 'vitest'
import { projectZip } from '../../docs/app/utils/playZip'
import { batchFiles } from '../../playgrounds/repl/src/playBatch'
import { planFiles } from '../../playgrounds/repl/src/projectOperations'

const app = '<script setup lang="ts">import Card from "./Card.vue"\nconst note = "./Card.vue"</script><template><Card /></template>'
const files = { 'App.vue': app, 'Card.vue': '<template><div>Пример</div></template>', 'index.ts': 'export {default} from "./Card.vue"' }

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
