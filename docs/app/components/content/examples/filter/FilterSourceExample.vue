<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import type { FieldSchema, FilterDataSource, FilterSnapshot, Query } from '@bxshefby/b24ui-nuxt'

const scope = { memberId: 'demo', install: 'docs', user: 'guest', context: 'list', dataset: 'orders', revision: '1' }
const rights = { filterable: true, displayable: true, sortable: false, editable: false }
const field: FieldSchema = {
  key: 'order.title', name: 'TITLE', title: 'Название', type: 'string',
  multiple: false, operators: ['contains'], capabilities: rights, permissions: rights
}
const fields = [field]
const defaults: FilterSnapshot = { applied: { logic: 'and', conditions: [] }, visibleFields: [], summary: { tokens: [] } }
const current = ref(defaults)
const orders = [{ title: 'Чай' }, { title: 'Кофе' }]
function matches(query: Query, signal: AbortSignal) {
  signal.throwIfAborted()
  const { logic, conditions } = query.applied
  if (logic !== 'and' || query.sorting.length) throw new Error('Запрос не поддерживается')
  return conditions.reduce((rows, rule) => {
    if (!('field' in rule) || rule.field !== field.key || rule.operator !== 'contains' || typeof rule.value !== 'string') {
      throw new Error('Условие не поддерживается')
    }
    const needle = rule.value.toLowerCase()
    return rows.filter(row => row.title.toLowerCase().includes(needle))
  }, orders)
}
const source: FilterDataSource<{ title: string }> = {
  async listDatasets(_context, signal) {
    signal.throwIfAborted()
    return [{ id: scope.dataset, title: 'Заказы', kind: 'demo', revision: scope.revision }]
  },
  async getSchema(datasetId, signal) {
    signal.throwIfAborted()
    if (datasetId !== scope.dataset) throw new Error('Нет такого списка')
    return { version: 1, datasetId, revision: scope.revision, fields }
  },
  async listOptions() {
    return { items: [], more: false }
  },
  async list(query, signal) {
    const start = query.pageIndex * query.pageSize
    return matches(query, signal).slice(start, start + query.pageSize)
  },
  async count(query, signal) {
    return String(matches(query, signal).length)
  }
}
const rows = ref(orders)
const count = ref<string | null>(String(orders.length))
const error = ref(false)
let active: AbortController | undefined
onBeforeUnmount(() => active?.abort())
async function apply(value: FilterSnapshot) {
  current.value = value
  active?.abort()
  active = new AbortController()
  const { signal } = active
  const query: Query = { scope, applied: value.applied, select: [field.key], sorting: [], pageIndex: 0, pageSize: 20 }
  try {
    const [items, total] = await Promise.all([source.list(query, signal), source.count(query, signal)])
    if (signal.aborted) return
    rows.value = items
    count.value = total
    error.value = false
  } catch {
    if (!signal.aborted) error.value = true
  }
}
</script>

<template>
  <div class="w-full min-w-0 space-y-3">
    <B24FilterPanel :model-value="current" :defaults="defaults" :fields="fields" :search-field="field.key" @apply="apply" />
    <p v-if="error" role="alert">Не удалось загрузить заказы</p>
    <p v-else>Найдено {{ count }} · {{ rows.map(row => row.title).join(', ') }}</p>
  </div>
</template>
