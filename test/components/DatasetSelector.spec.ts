import type { FilterCondition, FilterSchema, Query } from '../../src/runtime/types/filter'
import { describe, expect, it, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import Selector from '../../src/runtime/components/DatasetSelector.vue'
import Select from '../../src/runtime/components/Select.vue'
import { planDatasetChange } from '../../src/runtime/utils/dataset'
import { bi, chartFilter, crm, mapping, ordersSchema, provider } from '../fixtures/datasets'
import { query, schema, scope } from '../fixtures/filter'

const signal = new AbortController().signal
const props = { current: schema, query, provider, mapping, context: scope, validate: async () => true }
describe('DatasetSelector', () => {
  it('previews the loss before applying a new page and revision', async () => {
    const wrapper = await mountSuspended(Selector, { props })
    await flushPromises()
    wrapper.findComponent(Select).vm.$emit('update:modelValue', 'bi.orders')
    await flushPromises()
    expect(wrapper.text()).toContain('crm.deal.opportunity · >=')
    expect(wrapper.emitted('apply')).toBeUndefined()
    await wrapper.get('[data-slot=actions] button').trigger('click')
    await flushPromises()
    expect(wrapper.emitted('apply')?.[0]?.[0]).toMatchObject({ pageIndex: 0, scope: { dataset: 'bi.orders', revision: '2' }, applied: { conditions: [] } })
    expect(query.applied.conditions).toHaveLength(1)
    wrapper.unmount()
  })
  it('never calls a provider without context', async () => {
    const listDatasets = vi.fn(provider.listDatasets)
    const wrapper = await mountSuspended(Selector, { props: { ...props, provider: { ...provider, listDatasets }, context: { ...scope, user: ' ' } } })
    expect(listDatasets).not.toHaveBeenCalled()
    expect(wrapper.find('[role=alert]').exists()).toBe(true)
    wrapper.unmount()
  })
  it('discards a late schema even when the adapter ignores abort', async () => {
    let resolve!: (schema: FilterSchema) => void
    const late = new Promise<FilterSchema>((done) => {
      resolve = done
    })
    const wrapper = await mountSuspended(Selector, { props: { ...props, provider: { ...provider, getSchema: () => late } } })
    await flushPromises()
    wrapper.findComponent(Select).vm.$emit('update:modelValue', 'bi.orders')
    await flushPromises()
    await wrapper.get('[data-slot=actions] button').trigger('click')
    resolve(ordersSchema)
    await flushPromises()
    expect(wrapper.find('[data-slot=preview]').exists()).toBe(false)
    expect(wrapper.emitted('invalidate')).toHaveLength(1)
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    wrapper.unmount()
  })
  it('requires explicit keys, checks scope and resets page even for nested filters', async () => {
    const target = (await provider.listDatasets(scope, signal))[1]!
    const original: Query = { ...query, pageIndex: 5, applied: { logic: 'or', conditions: [query.applied] } }
    const plan = planDatasetChange(scope, original, schema, target, ordersSchema, mapping)
    expect(plan.next.select).toEqual(['bi.orders.title', 'bi.orders.amount'])
    expect(plan.next.pageIndex).toBe(0)
    expect(plan.next.applied.conditions).toEqual([])
    expect(planDatasetChange(scope, original, schema, target, ordersSchema).next.select).toEqual([])
    expect(() => planDatasetChange({ ...scope, user: '2' }, original, schema, target, ordersSchema)).toThrow()
    expect(() => planDatasetChange(scope, original, schema, { ...target, revision: '3' }, ordersSchema)).toThrow()
    await expect(crm.getSchema(target.id, signal)).rejects.toThrow()
    await expect(bi.getSchema(schema.datasetId, signal)).rejects.toThrow()
  })
  it('isolates nested values in the proposed filter', async () => {
    const target = (await bi.listDatasets(scope, signal))[0]!
    const { next } = planDatasetChange(scope, query, schema, target, ordersSchema, mapping)
    const value = ['N']
    next.applied.conditions = [{ field: 'bi.orders.region', operator: 'in', value }]
    const draft = planDatasetChange(scope, next, ordersSchema, target, ordersSchema)
    const condition = draft.next.applied.conditions[0] as FilterCondition
    expect(condition.value).toEqual(value)
    expect(condition.value).not.toBe(value)
  })
  it('checks BI default, cascade, search, reload, single/multi, range and chart restrictions', async () => {
    const target = (await bi.listDatasets(scope, signal))[0]!
    const { next } = planDatasetChange(scope, query, schema, target, ordersSchema, mapping)
    const single: FilterCondition = { field: 'bi.orders.region', operator: '=', value: 'N' }
    expect(chartFilter(next, 'orders').conditions).toEqual([single])
    const options = { scope: next.scope, search: '2', page: 1, limit: 10, dependencies: [single] }
    expect((await bi.listOptions('bi.orders.city', options, signal)).items).toEqual([{ label: 'N2', value: 'N2' }])
    await expect(bi.listOptions('bi.orders.city', { ...options, scope }, signal)).rejects.toThrow()
    next.applied.conditions = [single, { ...single, operator: 'in', value: ['N', 'S'] }, { field: 'bi.orders.amount', operator: 'between', value: { from: 0, to: 100 } }]
    expect(chartFilter(JSON.parse(JSON.stringify(next)), 'revenue').conditions).toEqual(next.applied.conditions)
    expect(() => chartFilter(next, 'orders')).toThrow()
    expect(() => chartFilter(next, '')).toThrow()
    expect(() => chartFilter(query, 'revenue')).toThrow()
  })
})
