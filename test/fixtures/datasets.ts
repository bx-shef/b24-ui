import type { Dataset, DatasetProvider, FilterContext, FilterSchema, OptionsProvider, Query } from '../../src/runtime/types/filter'
import { assertDatasetContext } from '../../src/runtime/utils/dataset'
import { field, schema, scope } from './filter'

const deals: Dataset = { id: schema.datasetId, revision: '1', title: 'CRM · Сделки', kind: 'crm' }
const orders: Dataset = { id: 'bi.orders', revision: '2', title: 'BI · Заказы', kind: 'bi' }
const region = { ...field('region', 'Регион', 'enum', orders.id), operators: ['=', 'in'] as const }
export const ordersSchema: FilterSchema = {
  version: 1, datasetId: orders.id, revision: orders.revision,
  fields: [
    field('title', 'Название', 'string', orders.id),
    { ...region, operators: [...region.operators] },
    { ...field('city', 'Город', 'enum', orders.id), dependencies: [region.key] },
    { ...field('amount', 'Сумма', 'decimal', orders.id), operators: ['between'] }
  ]
}
export const mapping = { 'crm.deal.title': 'bi.orders.title', 'crm.deal.opportunity': 'bi.orders.amount' } as const

function allowed(c: FilterContext) {
  assertDatasetContext(c)
  if (c.memberId !== scope.memberId || c.install !== scope.install || c.user !== scope.user || c.context !== scope.context) throw new Error('Forbidden')
}
export const crm: DatasetProvider = {
  async listDatasets(context) {
    allowed(context)
    return [deals]
  },
  async getSchema(id) {
    if (id !== deals.id) throw new Error('Unknown CRM source')
    return schema
  }
}

export const bi: DatasetProvider & OptionsProvider = {
  async listDatasets(context) {
    allowed(context)
    return [orders]
  },
  async getSchema(id) {
    if (id !== orders.id) throw new Error('Unknown BI source')
    return ordersSchema
  },
  async listOptions(key, request) {
    allowed(request.scope)
    if (request.scope.dataset !== orders.id || request.scope.revision !== orders.revision) throw new Error('Wrong source')
    const parent = request.dependencies?.find(c => c.field === region.key)?.value
    const values = key === region.key ? ['N', 'S'] : key === 'bi.orders.city' && (parent === 'N' || parent === 'S') ? [parent + '1', parent + '2'] : []
    const items = values.filter(v => v.includes(request.search)).map(value => ({ value, label: value }))
    return { items, more: false }
  }
}

// QA only. Never accept a chart outside the dashboard binding.
export function chartFilter(query: Query, chart: string) {
  allowed(query.scope)
  if (query.scope.dataset !== orders.id || query.scope.revision !== orders.revision || !['orders', 'revenue'].includes(chart)) throw new Error('Wrong scope')
  const conditions = query.applied.conditions.length ? query.applied.conditions : [{ field: region.key, operator: '=', value: 'N' }]
  for (const item of conditions) {
    if ('logic' in item) throw new Error('Unsupported group')
    const { field: key, operator, value } = item
    if (key === region.key) {
      const values = operator === 'in' && Array.isArray(value) ? value : operator === '=' ? [value] : []
      if (values.length && values.every(v => v === 'N' || v === 'S')) continue
    }
    if (key === 'bi.orders.amount' && chart === 'revenue' && operator === 'between' && value && typeof value === 'object' && 'from' in value
      && typeof value.from === 'number' && typeof value.to === 'number' && Number.isFinite(value.from) && Number.isFinite(value.to) && value.from <= value.to) continue
    throw new Error('Invalid binding')
  }
  return { chart, dataset: orders.id, conditions, logic: query.applied.logic }
}

export const provider: DatasetProvider = {
  async listDatasets(context, signal) {
    return [...await crm.listDatasets(context, signal), ...await bi.listDatasets(context, signal)]
  },
  getSchema(id, signal) {
    return (id === deals.id ? crm : bi).getSchema(id, signal)
  }
}
