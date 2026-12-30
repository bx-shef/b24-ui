import { expect, it, vi } from 'vitest'
import { dealScope, dealSource, demoSdk } from '../../playgrounds/nuxt/app/qa590/demo'
import { mockRest } from '../../playgrounds/nuxt/app/qa590/mock.mjs'
import { useFilterPanel } from '../../src/runtime/composables/useFilterPanel'
import { createFilterLoader } from '../../src/runtime/utils/filter-page'
import { createPresetStore } from '../../src/runtime/utils/presetStore'
import { query, schema as fixture } from '../fixtures/filter'

it('submits the selected preset to the table source only on Apply', async () => {
  const rest = mockRest({})
  const loader = createFilterLoader(dealSource(demoSdk(rest)))
  let raw: string | null = null
  // The mock provider takes numeric amounts, while the shared editor fixture uses decimal strings.
  const schema = { ...fixture, fields: fixture.fields.map(f => f.key === 'crm.deal.opportunity' ? { ...f, type: 'number' as const } : f) }
  const store = createPresetStore({
    scope: dealScope, schema, titles: ['QA'], allow: c => c.field === 'crm.deal.opportunity' && c.value === 100,
    storage: { getItem: () => raw, setItem: (_, data) => { raw = data } }
  })
  const preset = await store.save({
    version: 1, id: 'qa', revision: 0, scope: { ...dealScope, kind: 'personal' }, name: 'QA',
    applied: { logic: 'and', conditions: [{ field: 'crm.deal.opportunity', operator: '>=', value: 100 }] },
    visibleFields: query.select, permissions: { edit: true, delete: true }
  }, 0)
  const defaults = { applied: { logic: 'and' as const, conditions: [] }, visibleFields: query.select, summary: { tokens: [] } }
  const commit = vi.fn()
  const panel = useFilterPanel({ modelValue: defaults, defaults, fields: schema.fields }, commit)
  panel.select(preset)
  expect(commit).not.toHaveBeenCalled()
  expect(rest.calls).toHaveLength(0)
  panel.apply()
  expect(commit).toHaveBeenCalledOnce()
  const snapshot = commit.mock.calls[0]![0]
  expect(snapshot.summary.tokens).toEqual([{ id: 'qa', label: 'QA', kind: 'preset' }])
  const page = await loader.load({
    ...query, scope: dealScope, applied: snapshot.applied, pageIndex: 0,
    sorting: [{ id: 'crm.deal.opportunity', desc: true }]
  })
  expect(page).toMatchObject({ status: 'success', data: { count: '82' } })
  expect(rest.calls[2]!.params.filter).toEqual(rest.calls[3]!.params.filter)
})
