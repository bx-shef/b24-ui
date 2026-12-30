import { expect, it, vi } from 'vitest'
import { createPresetStore, presetKey } from '../../src/runtime/utils/presetStore'
import { useFilterPanel } from '../../src/runtime/composables/useFilterPanel'
import type { FilterPreset, PresetScope } from '../../src/runtime/types/filter'
import { query, schema, scope } from '../fixtures/filter'

const personal: PresetScope = { ...scope, kind: 'personal' }
const sample: FilterPreset = {
  scope: personal, id: 'qa', name: 'QA', revision: 0, version: 1, permissions: { edit: true, delete: true },
  applied: query.applied, visibleFields: query.select
}
function setup() {
  const values = new Map<string, string>()
  const storage = { getItem: (k: string) => values.get(k) ?? null, setItem: (k: string, v: string) => values.set(k, v) }
  const options = { scope, schema, storage, titles: ['QA', 'Copy'], allow: (c: { value: unknown }) => c.value === '100' }
  const store = createPresetStore(options)
  const list = (s = personal) => store.list(s, new AbortController().signal)
  return { options, values, list, store }
}
it.each(['user', 'memberId', 'install', 'dataset', 'context'] as const)('isolates %s on read, update and delete', async (key) => {
  const { store, list } = setup()
  const other = { ...personal, [key]: 'other' }
  await store.save(sample, 0)
  await expect(list(other)).rejects.toThrow('forbidden')
  await expect(store.save({ ...sample, scope: other }, 0)).rejects.toThrow('forbidden')
  await expect(store.remove(other, sample.id, 1)).rejects.toThrow('forbidden')
  expect(await list()).toHaveLength(1)
  expect(() => presetKey({ ...personal, [key]: ' ' })).toThrow('invalid')
})
it.each(['system', 'shared'] as const)('never trusts %s edit permissions', async (kind) => {
  const { options, values } = setup()
  const s = { ...personal, kind }
  const preset = { ...sample, scope: s }
  const store = createPresetStore({ ...options, catalog: [preset] })
  expect((await store.list(s, new AbortController().signal))[0]?.permissions).toEqual({ edit: false, delete: false })
  await expect(store.save(preset, 0)).rejects.toThrow('forbidden')
  await expect(store.remove(s, preset.id, 1)).rejects.toThrow('forbidden')
  expect(values.size).toBe(0)
})
it('keeps the persisted preset and applied state unchanged after Cancel and reload', async () => {
  const { store, options, values } = setup()
  const saved = await store.save(sample, 0)
  const before = values.get(presetKey(personal))
  const modelValue = { applied: query.applied, visibleFields: query.select, summary: { tokens: [] } }
  const commit = vi.fn()
  const panel = useFilterPanel({ modelValue, defaults: modelValue, fields: schema.fields, persistedPreset: saved }, commit)
  panel.select(saved)
  panel.update('crm.deal.id', { field: 'crm.deal.id', operator: '=', value: { entityType: 'contact', id: 42 } })
  panel.setFields([])
  panel.cancel()
  expect(commit).not.toHaveBeenCalled()
  expect(panel.draft.value).toEqual(modelValue)
  const [reloaded] = await createPresetStore(options).list(personal, new AbortController().signal)
  expect(reloaded).toEqual({ ...saved, order: 0 })
  expect(values.get(presetKey(personal))).toBe(before)
})
it('migrates independent pins, switches the default and clears it on toggle or deletion', async () => {
  const { store, values, list } = setup()
  const items = ['a', 'b', 'c'].map(id => ({ ...sample, id, revision: 1, pinned: true }))
  const seed = (rows: FilterPreset[]) => values.set(presetKey(personal), JSON.stringify({ version: 1, revision: scope.revision, items: rows }))
  const active = async () => (await list()).filter(p => p.pinned || p.isDefault).map(p => p.id)
  seed(items)
  expect(await active()).toEqual(['a'])
  seed(items.map(p => ({ ...p, isDefault: p.id === 'c' })))
  expect(await active()).toEqual(['c'])
  const a = await store.save({ ...(await list())[0]!, pinned: true }, 1)
  expect(await active()).toEqual(['a'])
  const cleared = await store.save({ ...a, isDefault: false }, a.revision)
  expect(await active()).toEqual([])
  const selected = await store.save({ ...cleared, isDefault: true }, cleared.revision)
  await store.remove(personal, selected.id, selected.revision)
  expect(await active()).toEqual([])
})

it('writes a single default during schema migration and keeps it when renamed and reopened', async () => {
  const { options, values } = setup()
  const items = ['a', 'b', 'c'].map(id => ({ ...sample, id, revision: 4, pinned: true, isDefault: id === 'b' }))
  const key = presetKey(personal)
  values.set(key, JSON.stringify({ version: 1, revision: scope.revision, items }))
  const next = { ...personal, revision: '2' }
  const open = () => createPresetStore({ ...options, scope: next, schema: { ...schema, revision: next.revision } })
  const plan = open().prepareMigration()
  const migrated = await plan.confirm(new Map(plan.fields.map(k => [k, k])))
  expect(migrated.map(p => [p.pinned, p.isDefault])).toEqual([[false, false], [true, true], [false, false]])
  expect(JSON.parse(values.get(key)!).items).toEqual(migrated)
  const original = migrated[1]!
  expect(original.revision).toBeGreaterThan(4)
  const renamed = await open().save({ ...original, name: 'Copy' }, original.revision)
  expect(renamed.revision).toBeGreaterThan(original.revision)
  await expect(open().remove(next, original.id, original.revision)).rejects.toThrow('conflict')
  expect(await open().list(next, new AbortController().signal)).toMatchObject([
    { id: 'a', pinned: false }, { ...renamed, id: 'b', name: 'Copy', pinned: true, isDefault: true }, { id: 'c', pinned: false }
  ])
})

it('captures the pin intent before waiting for a browser lock', async () => {
  const { store, list } = setup()
  const saved = await store.save(sample, 0)
  const input: FilterPreset = { ...saved, pinned: true }
  vi.stubGlobal('navigator', { locks: { request: (_key: string, commit: () => unknown) => Promise.resolve().then(commit) } })
  try {
    const pending = store.save(input, input.revision)
    delete input.pinned
    await pending
    expect(await list()).toMatchObject([{ pinned: true, isDefault: true }])
  } finally {
    vi.unstubAllGlobals()
  }
})

it('commits order and defaults atomically and rejects stale operations', async () => {
  const { store, list } = setup()
  const a = await store.save({ ...sample, isDefault: true }, 0)
  await store.save({ ...sample, id: 'second', name: 'Copy', pinned: true, isDefault: true }, 0)
  await expect(store.save(a, 1)).rejects.toThrow('conflict')
  await expect(store.remove(personal, a.id, 1)).rejects.toThrow('conflict')
  const old = await list()
  expect(old.map(p => p.isDefault)).toEqual([false, true])
  await store.layout(old, { id: a.id, index: 1 })
  expect((await list())[1]?.id).toBe(a.id)
  await expect(store.layout(old)).rejects.toThrow('conflict')
  await store.layout(await list())
  expect((await list()).some(p => p.isDefault || p.pinned)).toBe(false)
  const p = (await list())[0]!
  const renamed = await store.save({ ...p, name: 'QA' }, p.revision)
  await store.remove(personal, renamed.id, renamed.revision)
  expect(await list()).toHaveLength(1)
})
it('rejects nested unknown fields, schema drift, unapproved titles and values without overwriting', async () => {
  const { store, values, options } = setup()
  const saved = await store.save({ ...sample, ...{ token: 'secret' } }, 0)
  const raw = values.get(presetKey(personal))
  expect(raw).not.toContain('secret')
  await expect(store.save({ ...saved, name: 'secret' }, 1)).rejects.toThrow('forbidden')
  await expect(store.save({ ...saved, visibleFields: ['unknown.id'] }, 1)).rejects.toThrow('conflict')
  for (const field of ['unknown.id', 'crm.deal.title'] as const) {
    await expect(store.save({ ...saved, applied: { logic: 'or', conditions: [{ logic: 'and', conditions: [{ field, operator: '=', value: 'secret' }] }] } }, 1)).rejects.toThrow()
  }
  const next = { ...personal, revision: '2' }
  const migrated = createPresetStore({ ...options, scope: next, schema: { ...schema, revision: '2' } })
  await expect(migrated.list(next, new AbortController().signal)).rejects.toThrow('conflict')
  await expect(migrated.save({ ...sample, scope: next }, 0)).rejects.toThrow('conflict')
  expect(values.get(presetKey(personal))).toBe(raw)
})

it('cannot overwrite a recreated preset with an old revision', async () => {
  const { store, list } = setup()
  const old = await store.save(sample, 0)
  await store.remove(personal, old.id, old.revision)
  const next = await store.save({ ...sample, name: 'Copy' }, 0)
  expect(next.revision).toBeGreaterThan(old.revision)
  await expect(store.save(old, old.revision)).rejects.toThrow('conflict')
  await expect(store.remove(personal, old.id, old.revision)).rejects.toThrow('conflict')
  expect((await list())[0]?.name).toBe('Copy')
})

it('rejects a catalog collision with an existing personal id', async () => {
  const { store, options } = setup()
  await store.save(sample, 0)
  const catalog = [{ ...sample, scope: { ...scope, kind: 'system' as const } }]
  const next = createPresetStore({ ...options, catalog })
  await expect(next.list(personal, new AbortController().signal)).rejects.toThrow('conflict')
})

it('rejects extra attributes nested inside a permitted reference', async () => {
  const { options, values } = setup()
  const store = createPresetStore({ ...options, allow: () => true })
  const value = { entityType: 'contact', id: 42, label: 'private', token: 'secret' }
  await expect(store.save({ ...sample, applied: { logic: 'and', conditions: [{ field: 'crm.deal.id', operator: '=', value }] } }, 0)).rejects.toThrow()
  expect(values.size).toBe(0)
})

it('respects stored restrictions even if callers forge writable flags', async () => {
  const { store, list } = setup()
  const restricted = await store.save({ ...sample, isDefault: true, permissions: { edit: false, delete: false } }, 0)
  expect((await list())[0]?.permissions).toEqual({ edit: false, delete: false })
  await expect(store.save({ ...restricted, permissions: sample.permissions }, restricted.revision)).rejects.toThrow('forbidden')
  await expect(store.remove(personal, restricted.id, restricted.revision)).rejects.toThrow('forbidden')
  await expect(store.layout(await list())).rejects.toThrow('forbidden')
  await expect(store.save({ ...sample, id: 'second', isDefault: true }, 0)).rejects.toThrow('forbidden')
})

it.each(['user', 'memberId', 'install', 'dataset', 'context'] as const)('keeps distinct %s stores isolated after reload', async (key) => {
  const { store, options } = setup()
  const other = { ...personal, [key]: 'other' }
  const otherOptions = {
    ...options, scope: other, schema: { ...schema, datasetId: other.dataset },
    allow: (c: { value: unknown }) => c.value === '200'
  }
  const applied: FilterPreset['applied'] = {
    logic: 'and', conditions: [{ field: 'crm.deal.opportunity', operator: '>=', value: '200' }]
  }
  await store.save(sample, 0)
  await createPresetStore(otherOptions).save({ ...sample, scope: other, name: 'Copy', applied }, 0)
  const signal = new AbortController().signal
  expect(await createPresetStore(options).list(personal, signal)).toMatchObject([{ name: 'QA', applied: sample.applied }])
  expect(await createPresetStore(otherOptions).list(other, signal)).toMatchObject([{ name: 'Copy', applied }])
})

it('requires an explicit complete field mapping and rejects stale migration approvals', async () => {
  const { store, options, values } = setup()
  const saved = await store.save({ ...sample, applied: { logic: 'or', conditions: [sample.applied] } }, 0)
  const next = { ...personal, revision: '2' }
  const updated = createPresetStore({ ...options, scope: next, schema: { ...schema, revision: '2' } })
  const plan = updated.prepareMigration()
  expect(plan.fields).toEqual(query.select)
  const before = values.get(presetKey(personal))
  await expect(plan.confirm(new Map())).rejects.toThrow('conflict')
  expect(values.get(presetKey(personal))).toBe(before)
  const mapping = new Map(query.select.map(k => [k, k] as const))
  await store.save({ ...saved, name: 'Copy' }, saved.revision)
  await expect(plan.confirm(mapping)).rejects.toThrow('conflict')
  await updated.prepareMigration().confirm(mapping)
  expect(await updated.list(next, new AbortController().signal)).toMatchObject([{ name: 'Copy', applied: saved.applied, scope: next }])
})

it('maps missing fields in visible keys and nested conditions without discarding them', async () => {
  const { store, options } = setup()
  await store.save({ ...sample, applied: { logic: 'or', conditions: [sample.applied] } }, 0)
  const updated = createPresetStore({ ...options, schema: { ...schema, fields: schema.fields.filter(f => f.key !== 'crm.deal.opportunity') } })
  await expect(updated.list(personal, new AbortController().signal)).rejects.toThrow('conflict')
  const plan = updated.prepareMigration()
  await expect(plan.confirm(new Map(plan.fields.map(k => [k, k])))).rejects.toThrow('conflict')
  const changed = createPresetStore({ ...options, schema: { ...schema, fields: schema.fields.map(f => f.key === 'crm.deal.opportunity' ? { ...f, key: 'crm.deal.total' as const } : f) } })
  const [result] = await changed.prepareMigration().confirm(new Map([['crm.deal.opportunity', 'crm.deal.total'], ['crm.deal.title', 'crm.deal.title']]))
  expect(result?.visibleFields).toContain('crm.deal.total')
  expect(result?.applied).toMatchObject({ conditions: [{ conditions: [{ field: 'crm.deal.total', value: '100' }] }] })
})

it('requires Web Locks for localStorage mutations but still permits reads and isolated memory writes', async () => {
  const { options, values } = setup()
  const calls: string[] = []
  const locks = {
    request(key: string, commit: () => unknown) {
      calls.push(key)
      return commit()
    }
  }
  vi.stubGlobal('window', { localStorage: options.storage })
  vi.stubGlobal('navigator', { locks })
  try {
    const store = createPresetStore({ ...options, storage: undefined })
    const saved = await store.save(sample, 0)
    const key = presetKey(personal)
    expect(calls).toEqual([key])
    const before = values.get(key)
    vi.stubGlobal('navigator', {})
    const items = await store.list(personal, new AbortController().signal)
    expect(items).toEqual([{ ...saved, order: 0 }])
    await expect(store.save({ ...saved, name: 'Copy' }, saved.revision)).rejects.toThrow('web-locks-required')
    await expect(store.remove(personal, saved.id, saved.revision)).rejects.toThrow('web-locks-required')
    await expect(store.layout(items)).rejects.toThrow('web-locks-required')
    const plan = store.prepareMigration()
    await expect(plan.confirm(new Map(plan.fields.map(k => [k, k])))).rejects.toThrow('web-locks-required')
    await expect(createPresetStore(options).save(saved, saved.revision)).rejects.toThrow('web-locks-required')
    expect(values.get(key)).toBe(before)
    const isolated = setup()
    const pending = isolated.store.save(sample, 0)
    expect(isolated.values.size).toBe(1)
    await pending
  } finally {
    vi.unstubAllGlobals()
  }
})

it('treats starter filters like new filters and respects a saved empty list', async () => {
  const { options } = setup()
  const initialPersonal = [{ ...sample, revision: 1 }]
  const open = () => createPresetStore({ ...options, initialPersonal })
  const list = () => open().list(personal, new AbortController().signal)
  const store = open()
  await store.save({ ...sample, id: 'new', name: 'Copy' }, 0)
  await store.layout(await list(), { id: sample.id, index: 1 })
  const [created, starter] = await list()
  expect([created!.id, starter!.id]).toEqual(['new', sample.id])
  const edited = await store.save({ ...starter!, pinned: true }, starter!.revision)
  expect(edited.pinned).toBe(true)
  await store.remove(personal, edited.id, edited.revision)
  await store.remove(personal, created!.id, created!.revision)
  expect(await list()).toEqual([])
  expect(initialPersonal[0]).toEqual({ ...sample, revision: 1 })
})

it('isolates namespaced presets and waits for the storage acknowledgement', async () => {
  const { options, values } = setup()
  const a = createPresetStore({ ...options, filterId: 'a' })
  const b = createPresetStore({ ...options, filterId: 'b' })
  const saved = await a.save(sample, 0)
  expect(values.has(presetKey(personal, 'a'))).toBe(true)
  expect(values.has(presetKey(personal))).toBe(false)
  expect(await b.list(personal, new AbortController().signal)).toEqual([])
  expect(() => presetKey(personal, ' ')).toThrow('invalid')
  const denied = createPresetStore({
    ...options, filterId: 'a',
    storage: {
      getItem: options.storage.getItem,
      async setItem() {
        throw new Error('denied')
      }
    }
  })
  await expect(denied.remove(personal, saved.id, saved.revision)).rejects.toThrow('denied')
  expect(await a.list(personal, new AbortController().signal)).toHaveLength(1)
})
