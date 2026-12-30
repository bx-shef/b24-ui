import { expect, it } from 'vitest'
import { createFilterStorage } from '../../src/runtime/utils/filterStorage'
import { query, scope } from '../fixtures/filter'

const selection = { snapshot: { applied: query.applied, visibleFields: query.select }, pageSize: 10, sorting: [] }

it('observes pending asynchronous writes on the same key and leaves independent reads unblocked', async () => {
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  const entries = new Map<string, string>()
  const { view } = createFilterStorage({
    async setItem(id, value) {
      await gate
      entries.set(id, value)
    },
    async removeItem(id) {
      await gate
      entries.delete(id)
    },
    async getItem(id) { return entries.get(id) ?? null }
  })
  const initial = view.save(scope, 'a', selection)
  const next = view.save(scope, 'a', { ...selection, pageSize: 20 })
  const result = view.load(scope, 'a')
  expect(await view.load(scope, 'b')).toBeNull()
  release()
  await Promise.all([initial, next])
  expect(await result).toEqual({ ...selection, pageSize: 20 })
  const remove = view.clear(scope, 'a')
  expect(await view.load(scope, 'a')).toBeNull()
  await remove
})

it('isolates malformed foreign keys without ignoring a real schema change or corrupt record', async () => {
  const entries = new Map<string, string>([
    ['b24.filter.view.v1.{broken', 'invalid'],
    ['b24.filter.view.v1.["foreign","other","user","context","dataset","","id"]', 'invalid']
  ])
  const { view } = createFilterStorage({
    keys: () => entries.keys(),
    getItem: id => entries.get(id) ?? null,
    setItem: (id, value) => { entries.set(id, value) },
    removeItem: (id) => { entries.delete(id) }
  })
  expect(await view.load(scope, 'id')).toBeNull()
  await view.save(scope, 'id', selection)
  await expect(view.load({ ...scope, revision: 'new' }, 'id')).rejects.toThrow('schema-changed')
  for (const key of entries.keys()) entries.set(key, '{')
  await expect(view.load(scope, 'id')).rejects.toThrow()
})
