import { describe, expect, it, vi } from 'vitest'
import { reactive } from 'vue'
import type { Query } from '../../src/runtime/types/filter'
import { OperatorCodec } from '../../src/runtime/utils/operatorCodec'
import { createFilterLoader } from '../../src/runtime/utils/filter-page'
import { createCrmSource } from '../../playgrounds/nuxt/app/qa590/source'
import { dealScope, dealSource, demoSdk } from '../../playgrounds/nuxt/app/qa590/demo'
import { matchingIds, mockRest } from '../../playgrounds/nuxt/app/qa590/mock.mjs'

const signal = new AbortController().signal
function query(): Query {
  return {
    scope: { ...dealScope }, pageSize: 10, pageIndex: 0, select: ['crm.deal.title', 'crm.deal.opportunity'],
    sorting: [{ id: 'crm.deal.opportunity', desc: true }],
    applied: { logic: 'and', conditions: [{ field: 'crm.deal.opportunity', operator: '>=', value: 100 }] }
  }
}

describe('scoped table provider', () => {
  it.each(['text', 'field', 'both'])('finds the displayed untitled deal by %s without changing presence', async (mode) => {
    const source = dealSource(demoSdk(mockRest({ search: mode === 'field' ? '' : 'без названия' })))
    const q = query()
    q.applied.conditions = mode === 'text' ? [] : [{ field: 'crm.deal.title', operator: '=', value: 'Без названия' }]
    expect(await source.list(q, signal)).toMatchObject([{ id: 1, title: '' }])
    expect(await source.count(q, signal)).toBe('1')
    expect(matchingIds('crm.deal.title', 'empty')).toEqual([1])
  })
  it('hides operators denied by the host and rejects stale predicates before reading rows', async () => {
    const rest = mockRest({})
    const source = createCrmSource(demoSdk(rest), {
      scope: dealScope, entity: 2,
      baseScope: { logic: 'and', conditions: [] },
      permissions: name => ({ displayable: true, sortable: true, filterable: name !== 'opportunity', editable: false }),
      operators: () => ['=', '>=']
    })
    const schema = await source.getSchema(dealScope.dataset, signal)
    expect(schema.fields.find(f => f.name === 'opportunity')).toMatchObject({
      permissions: { filterable: false }, operators: []
    })
    await expect(source.list(query(), signal)).rejects.toThrow('invalid')
    await expect(source.count(query(), signal)).rejects.toThrow('invalid')
    expect(rest.calls).toHaveLength(2)
  })
  it('keeps deal comments readable without silently dropping an unsupported v3 condition', async () => {
    const rest = mockRest({})
    const source = dealSource(demoSdk(rest))
    const field = 'crm.deal.comments'
    const schema = await source.getSchema(dealScope.dataset, signal)
    expect(schema.fields.find(f => f.key === field)).toMatchObject({
      capabilities: { filterable: false, displayable: true }, operators: []
    })
    const q = query()
    q.applied.conditions = [{ field, operator: '=', value: 'QA' }]
    await expect(source.list(q, signal)).rejects.toThrow('invalid')
    await expect(source.count(q, signal)).rejects.toThrow('invalid')
    expect(rest.calls).toHaveLength(2)
    const rows = await source.list({ ...query(), select: [field] }, signal)
    expect(rows[0]).toMatchObject({ comments: expect.stringMatching(/^Заказ /) })
  })
  it('sends one flat v3 filter for a funnel, multiple stages and range bounds', async () => {
    const rest = mockRest({})
    const source = dealSource(demoSdk(rest))
    const q = query()
    q.applied.conditions.push(
      { logic: 'or', conditions: ['NEW', 'WON'].map(value => ({ field: 'crm.deal.stageId', operator: '=', value })) },
      { logic: 'and', conditions: [{ field: 'crm.deal.opportunity', operator: '<', value: 300 }] }
    )
    const rows = await source.list(q, signal)
    expect(rows.length).toBeGreaterThan(0)
    const count = await source.count(q, signal)
    expect(Number(count)).toBeGreaterThanOrEqual(rows.length)
    const expected = [['categoryId', '=', 0], ['opportunity', '>=', 100], ['stageId', 'in', ['NEW', 'WON']], ['opportunity', '<', 300]]
    expect(rest.calls[2]!.params.filter).toEqual(expected)
    expect(rest.calls[3]!.params.filter).toEqual(expected)
  })
  it.each(['date', 'datetime'] as const)('compiles calendar bounds and selected CRM links for list and count (%s)', async (type) => {
    const sdk = demoSdk(mockRest({}))
    const items = [
      { name: 'id', type: 'int', sortable: true, filterable: true },
      { name: 'when', type, filterable: true },
      ...['contactsId', 'observersId'].map(name => ({ name, type: 'array', elementType: 'int', filterable: true }))
    ]
    const original = sdk.actions.v3.call.make
    const list = vi.fn(async (_input: unknown) => ({ isSuccess: true, getErrors: () => [], getData: () => ({ result: { items: [] } }) }))
    sdk.actions.v3.call.make = async (input) => {
      if (input.method === 'crm.deal.field.list') return { isSuccess: true, getErrors: () => [], getData: () => ({ result: { items } }) }
      return input.method === 'crm.deal.list' ? list(input) : original(input)
    }
    const count = vi.fn(async () => ({ isSuccess: true, getErrors: () => [], getData: () => ({ count: { id: 0 } }) }))
    sdk.actions.v3.aggregate.make = count
    const source = createCrmSource(sdk, {
      entity: 2, scope: dealScope, baseScope: { logic: 'and', conditions: [] },
      permissions: () => ({ displayable: true, sortable: true, filterable: true, editable: false }),
      operators: () => ['=', 'in', '>=', '<']
    })
    const { fields } = await source.getSchema(dealScope.dataset, signal)
    const [when, contacts, observers] = ['when', 'contactsId', 'observersId'].map(name => fields.find(f => f.name === name)!)
    const q = { ...query(), sorting: [], select: [] }
    q.applied.conditions = [
      OperatorCodec.encode(when!, '=', { period: 'range', start: '2024-02-28', end: '2024-02-29', timezone: 'Europe/Minsk' }),
      OperatorCodec.encode(contacts!, 'in', [{ entityType: 'contact', id: '1' }, { entityType: 'contact', id: 2 }]),
      OperatorCodec.encode(observers!, 'in', [{ entityType: 'user', id: 3 }])
    ]
    await source.list(q, signal)
    await source.count(q, signal)
    const filter = [
      ['when', '>=', type === 'date' ? '2024-02-28' : '2024-02-27T21:00:00.000Z'],
      ['when', '<', type === 'date' ? '2024-03-01' : '2024-02-29T21:00:00.000Z'],
      ['contactsId', 'in', [1, 2]], ['observersId', 'in', [3]]
    ]
    for (const request of [list, count]) {
      expect(request).toHaveBeenCalledWith(expect.objectContaining({ params: expect.objectContaining({ filter }) }))
    }
    for (const value of [{ entityType: 'user', id: 1 }, { entityType: 'contact', id: '1e2' }, { entityType: 'contact', id: 1, all: true }]) {
      q.applied.conditions = [{ field: contacts!.key, operator: 'in', value: [value] }]
      await expect(source.list(q, signal)).rejects.toThrow('invalid')
    }
    for (const period of ['any', 'not-a-period']) {
      q.applied.conditions = [{ field: when!.key, operator: '=', value: { period, timezone: 'UTC' } }]
      await expect(source.count(q, signal)).rejects.toThrow('invalid')
    }
    expect(list).toHaveBeenCalledTimes(1)
    expect(count).toHaveBeenCalledTimes(1)
  })
  it('checks typed link IDs even when v3 reports multiple=false for an array', async () => {
    const sdk = demoSdk(mockRest({}))
    const original = sdk.actions.v3.call.make
    const field = 'crm.deal.contactsId'
    sdk.actions.v3.call.make = async (input) => {
      if (input.method !== 'crm.deal.field.list') return original(input)
      const items = [
        { name: 'id', type: 'int', sortable: true, filterable: true },
        { name: 'contactsId', type: 'array', elementType: 'int', multiple: false, filterable: true }
      ]
      return { isSuccess: true, getErrors: () => [], getData: () => ({ result: { items } }) }
    }
    const source = createCrmSource(sdk, {
      entity: 2, scope: dealScope, baseScope: { logic: 'and', conditions: [] },
      permissions: () => ({ displayable: true, sortable: true, filterable: true, editable: false }),
      operators: () => ['=', 'in', '>=']
    })
    const q = { ...query(), sorting: [], select: [] }
    const count = vi.fn(async () => ({ isSuccess: true, getErrors: () => [], getData: () => ({ count: { id: 2 } }) }))
    sdk.actions.v3.aggregate.make = count
    for (const value of [[], [0], [-1], [2.5], ['2']]) {
      q.applied.conditions = [{ field, operator: 'in', value }]
      await expect(source.count(q, signal)).rejects.toThrow('invalid')
    }
    expect(count).not.toHaveBeenCalled()
    q.applied.conditions = [{ field, operator: 'in', value: [1, 2] }]
    expect(await source.count(q, signal)).toBe('2')
    expect(count).toHaveBeenCalledWith(expect.objectContaining({ params: { filter: [['contactsId', 'in', [1, 2]]] } }))
  })
  it('isolates reactive queries, including nested proxies, before loading', async () => {
    const source = dealSource(demoSdk(mockRest({})))
    const q = reactive(query())
    const pending = createFilterLoader(source).load(q)
    q.applied.conditions = []
    expect(await pending).toMatchObject({ status: 'success', data: { count: '82' } })
    expect(await source.count({ ...q, applied: reactive(query().applied) }, signal)).toBe('82')
    expect(await source.count(q, signal)).toBe('90')
  })
  it('loads one schema and one immutable filter for list and aggregate', async () => {
    const rest = mockRest({})
    const source = dealSource(demoSdk(rest))
    const q = query()
    const pending = createFilterLoader(source).load(q)
    q.applied.conditions = []
    const result = await pending
    expect(result.status).toBe('success')
    if (result.status !== 'success') throw new Error('expected page')
    expect(result.data.items.slice(0, 4).map(r => r.id)).toEqual([119, 118, 117, 115])
    expect(result.data.count).toBe('82')
    expect(rest.calls.map(c => c.method)).toEqual(['rest.documentation.openapi', 'crm.deal.field.list', 'crm.deal.list', 'crm.deal.aggregate'])
    const params = rest.calls[2]!.params
    expect(params).toMatchObject({ order: { opportunity: 'DESC', id: 'ASC' }, select: ['id', 'title', 'opportunity'], pagination: { page: 1, limit: 10 } })
    expect(rest.calls[3]!.params).toEqual({ filter: params.filter, select: { count: ['id'] } })
    expect(await source.list({ ...query(), pageIndex: 1 }, signal)).toHaveLength(10)
    expect(rest.calls.at(-1)?.params.pagination).toEqual({ page: 2, limit: 10 })
  })
  it('cannot escape funnel 0 using OR, preserves false and exact names', async () => {
    const source = dealSource(demoSdk(mockRest({})))
    const q = query()
    q.applied = { logic: 'or', conditions: [1, 4].map(value => ({ field: 'crm.deal.id', operator: '=', value })) }
    q.select = ['crm.deal.UF_CRM_QA_FLAG']
    expect(await source.list(q, signal)).toEqual([{ id: 1, UF_CRM_QA_FLAG: false }])
    const schema = await source.getSchema('crm.deal', signal)
    expect(schema.fields.find(f => f.name === 'UF_CRM_QA_TAGS')).toMatchObject({ elementType: 'string', multiple: true, capabilities: { filterable: false, sortable: false, displayable: true }, permissions: { editable: false } })
    schema.fields.length = 0
    expect((await source.getSchema('crm.deal', signal)).fields.length).toBeGreaterThan(0)
  })
  it.each([[3, 'contact', 2], [4, 'company', 2], [1038, 'smartprocess1038', 1]] as const)('discovers %s from the host', async (entity, kind, size) => {
    const scope = { ...dealScope, dataset: 'crm.' + kind, context: 'all' }
    const source = createCrmSource(demoSdk(mockRest({})), {
      scope, entity, smartProcessIds: new Set([1038]), baseScope: { logic: 'and', conditions: [] },
      permissions: name => ({ displayable: name === 'id', sortable: true, filterable: true, editable: false }), operators: () => ['=']
    })
    const q: Query = { ...query(), scope, select: [], sorting: [], applied: { logic: 'and', conditions: [] } }
    expect(await source.list(q, signal)).toHaveLength(size)
    await expect(source.list({ ...q, select: [`${scope.dataset}.title`] }, signal)).rejects.toThrow('invalid')
  })
  it('rejects stale scopes and unsupported fields before requesting rows', async () => {
    const rest = mockRest({})
    const source = dealSource(demoSdk(rest))
    for (const key of Object.keys(dealScope)) {
      await expect(source.list({ ...query(), scope: { ...dealScope, [key]: 'other' } }, signal)).rejects.toThrow()
    }
    expect(rest.calls).toEqual([])
    for (const patch of [{ select: ['crm.deal.fake'] }, { pageIndex: -1 }, { sorting: [{ id: 'crm.deal.UF_CRM_QA_TAGS', desc: true }] },
      { applied: { logic: 'and', conditions: [{ field: 'crm.deal.title', operator: 'contains', value: '%' }] } },
      { applied: { logic: 'and', conditions: [{ field: 'crm.deal.id', operator: '=', value: '0' }] } }]) {
      await expect(source.list({ ...query(), ...patch } as Query, signal)).rejects.toThrow('invalid')
    }
    expect(rest.calls).toHaveLength(2)
  })
  it('rejects impossible transport dates and fractional pages before querying rows or count', async () => {
    const rest = mockRest({})
    const source = dealSource(demoSdk(rest))
    await source.getSchema(dealScope.dataset, signal)
    const q = query()
    q.applied.conditions = [{ field: 'crm.deal.UF_CRM_QA_DATE', operator: '=', value: '2026-02-31T10:00:00+03:00' }]
    await expect(source.list(q, signal)).rejects.toThrow('invalid')
    await expect(source.count(q, signal)).rejects.toThrow('invalid')
    await expect(source.list({ ...query(), pageIndex: Number.EPSILON / 2 }, signal)).rejects.toThrow('invalid')
    expect(rest.calls.map(call => call.method)).toEqual(['rest.documentation.openapi', 'crm.deal.field.list'])
    q.applied.conditions = [{ field: 'crm.deal.UF_CRM_QA_DATE', operator: '=', value: '2026-12-01T23:30:00+03:00' }]
    expect(await source.count(q, signal)).toBe('1')
    expect(await source.list(q, signal)).toHaveLength(1)
  })
  it('distinguishes unknown, empty, large and failed count', async () => {
    const q = query()
    q.applied.conditions = [{ field: 'crm.deal.id', operator: '=', value: 0 }]
    expect(await dealSource(demoSdk(mockRest({ aggregate: false }))).count(q, signal)).toBeNull()
    const sdk = demoSdk(mockRest({}))
    const ds = dealSource(sdk)
    expect(await ds.count(q, signal)).toBe('0')
    expect(await ds.list(q, signal)).toEqual([])
    sdk.actions.v3.aggregate.make = async () => ({ isSuccess: true, getData: () => ({ count: { id: '90071992547409931' } }), getErrors: () => [] })
    expect(await ds.count(q, signal)).toBe('90071992547409931')
    sdk.actions.v3.aggregate.make = async () => ({ isSuccess: false, getStatus: () => 403, getData: () => null, getErrors: () => [new Error('denied')] })
    await expect(ds.count(q, signal)).rejects.toThrow('forbidden')
  })
  it.each([['403', 'forbidden'], ['429', 'rateLimit'], ['500', 'server'], ['missing', 'unavailable'], ['404', 'network']])('does not retry %s via v2', async (fault, code) => {
    const rest = mockRest({ fault })
    await expect(dealSource(demoSdk(rest)).list(query(), signal)).rejects.toThrow(code)
    expect(rest.calls.length).toBeLessThanOrEqual(2)
  })
  it('rejects ambiguous totals and preserves numeric zero', async () => {
    const sdk = demoSdk(mockRest({}))
    const ds = dealSource(sdk)
    for (const id of [0, null, undefined, Number.MAX_SAFE_INTEGER + 1]) {
      sdk.actions.v3.aggregate.make = async () => ({ isSuccess: true, getData: () => ({ count: { id } }), getErrors: () => [] })
      if (id === 0) expect(await ds.count(query(), signal)).toBe('0')
      else await expect(ds.count(query(), signal)).rejects.toThrow('invalid')
    }
  })
  it('recognizes SDK cancellation without exposing an error', async () => {
    const sdk = demoSdk(mockRest({}))
    sdk.actions.v3.call.make = async () => ({ isSuccess: false, getErrors: () => [{ code: 'JSSDK_CALL_ABORTED' }], getData: () => null })
    expect(await createFilterLoader(dealSource(sdk)).load(query())).toEqual({ status: 'cancelled' })
  })
  it('requires POST field.list independently', async () => {
    const sdk = demoSdk(mockRest({}))
    sdk.actions.v3.call.make = async () => ({ isSuccess: true, getErrors: () => [], getData: () => ({ result: { paths: { '/crm.deal.list': { post: {} }, '/crm.deal.field.list': { get: {} } } } }) })
    await expect(dealSource(sdk).getSchema('crm.deal', signal)).rejects.toThrow('unavailable')
  })
  it('invalidates a late non-abortable count and aborts the list signal', async () => {
    const pending = Promise.withResolvers<string>()
    const list = vi.fn(async (_: Query, _signal: AbortSignal) => [])
    const loader = createFilterLoader({ list, count: vi.fn().mockReturnValueOnce(pending.promise).mockResolvedValue('0') })
    const first = loader.load(query())
    expect(await loader.load(query())).toEqual({ status: 'success', data: { items: [], count: '0' } })
    expect(list.mock.calls[0]![1].aborted).toBe(true)
    pending.reject(new Error('late failure'))
    expect(await first).toEqual({ status: 'cancelled' })
  })
})

// Consumer contracts only. SDK #343 / #347 are not runtime dependencies.
describe('migration examples for the SDK review', () => {
  it('maps page two to batch offset and sends the signal outside REST params', async () => {
    const rest = mockRest({})
    const sdk = demoSdk(rest)
    const source = dealSource(sdk)
    const q = { ...query(), pageIndex: 1 }
    const list = vi.spyOn(sdk.actions.v3.call, 'make')
    const aggregate = vi.spyOn(sdk.actions.v3.aggregate, 'make')
    const page = await source.list(q, signal)
    const count = await source.count(q, signal)
    const { method, params } = list.mock.calls.at(-1)![0]
    const { filter, order, select, pagination } = params!
    const batch = {
      method, filter, order, select, limit: pagination!.limit, offset: (pagination!.page - 1) * pagination!.limit, signal
    }
    expect(batch).toMatchObject({ method: 'crm.deal.list', limit: 10, offset: 10, order: { opportunity: 'DESC', id: 'ASC' }, signal })
    const request = { ...aggregate.mock.calls[0]![0], signal }
    expect(request.params).toEqual({ filter })
    expect(request.select).toEqual({ count: ['id'] })
    const result = await rest.call(batch.method, { select, filter, order, pagination: { limit: batch.limit, offset: batch.offset } }, batch.signal)
    const total = await rest.call(request.method, { ...request.params, select: request.select }, request.signal)
    expect({ items: result.result.items, count: total.result.count }).toEqual({ items: page, count: { id: count } })
  })
  it('requests descriptor properties separately from row selection and keeps literal UF names', async () => {
    const rest = mockRest({})
    const options = { method: 'crm.deal.field.list', select: ['name', 'multiple', 'elementType', 'filterable', 'sortable', 'editable'], signal } as const
    const result = await rest.call(options.method, { select: [...options.select] }, options.signal)
    expect(result.result.items).toContainEqual({ name: 'UF_CRM_QA_TAGS', multiple: true, elementType: 'string', filterable: false, sortable: false, editable: true })
    expect(rest.calls[0]?.params).toEqual({ select: options.select })
  })
})
