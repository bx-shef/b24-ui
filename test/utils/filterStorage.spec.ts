import { expect, it } from 'vitest'
import { createFilterStorage } from '../../src/runtime/utils/filterStorage'
import type { ViewState } from '../../src/runtime/utils/filterStorage'
import { query, scope } from '../fixtures/filter'

const layout = { visibleFields: query.select, select: query.select.slice(1) }
const view: ViewState = {
  snapshot: { applied: query.applied, visibleFields: query.select, search: 'test', presetId: 'p' },
  sorting: [{ id: 'crm.deal.title', desc: true }],
  pageSize: 10
}
function setup() {
  const data = new Map<string, string>()
  const port = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
    removeItem: (key: string) => data.delete(key)
  }
  return { port, data, ...createFilterStorage(port) }
}

it('restores layout and applied view independently without rows, summary or page index', async () => {
  const stores = setup()
  const extra = { ...view, rows: ['private'], pageIndex: 3, snapshot: { ...view.snapshot, summary: { tokens: ['private'] } } }
  await stores.layout.save(scope, 'a', { ...extra, ...layout })
  await stores.view.save(scope, 'a', extra)
  expect([...stores.data.values()].join()).not.toContain('private')
  const restored = createFilterStorage(stores.port)
  expect(await restored.view.load(scope, 'a')).toEqual(view)
  await restored.view.clear(scope, 'a')
  expect(await restored.view.load(scope, 'a')).toBeNull()
  expect(await restored.layout.load(scope, 'a')).toEqual(layout)
})

it('isolates each scope dimension and filter instance', async () => {
  const stores = setup()
  await stores.view.save(scope, 'a', view)
  for (const key of Object.keys(scope)) {
    expect(await stores.view.load({ ...scope, [key]: 'other' }, 'a')).toBeNull()
    await expect(stores.view.clear({ ...scope, [key]: '' }, 'a')).rejects.toThrow()
  }
  expect(await stores.view.load(scope, 'b')).toBeNull()
  await expect(stores.view.save(scope, ' ', view)).rejects.toThrow()
})

it('rejects invalid collections and nested values before replacing a good record', async () => {
  const stores = setup()
  await stores.view.save(scope, 'a', view)
  await expect(stores.layout.save(scope, 'a', { ...layout, select: [...query.select, ...query.select] })).rejects.toThrow()
  const entity = { entityType: 'user', id: 1, label: 'private' }
  const applied = { ...query.applied, conditions: [query.applied, { field: 'crm.owner', operator: 'in', value: [entity] } as const] }
  for (const invalid of [
    { pageSize: 0 }, { sorting: [...view.sorting, ...view.sorting] },
    { sorting: [{ id: 'crm.id', desc: 1 }] }, { snapshot: { ...view.snapshot, applied } },
    { snapshot: { ...view.snapshot, visibleFields: 'crm.id' } }
  ]) {
    await expect(stores.view.save(scope, 'a', { ...view, ...invalid } as ViewState)).rejects.toThrow()
  }
  expect(await stores.view.load(scope, 'a')).toEqual(view)
})

it('distinguishes missing, malformed and incompatible records and surfaces write failures', async () => {
  const stores = setup()
  expect(await stores.view.load(scope, 'a')).toBeNull()
  await stores.view.save(scope, 'a', view)
  const key = [...stores.data.keys()][0]!
  for (const raw of ['{', JSON.stringify({ version: 2, value: view }), JSON.stringify({ version: 1, value: { ...view, sorting: {} } })]) {
    stores.data.set(key, raw)
    await expect(stores.view.load(scope, 'a')).rejects.toThrow()
  }
  stores.port.setItem = () => {
    throw new Error('quota')
  }
  await expect(stores.view.save(scope, 'a', view)).rejects.toThrow('quota')
})
