<script setup lang="ts">
import { shallowRef } from 'vue'
import type { DatasetProvider, FilterContext, FilterSchema, Query } from '@bxshefby/b24ui-nuxt'

const context: FilterContext = { memberId: 'demo', install: 'example', user: 'viewer', context: 'list' }
const rights = { filterable: true, displayable: true, sortable: true, editable: false }
const datasets = [
  { id: 'orders', title: 'Заказы', kind: 'list', revision: '1' },
  { id: 'returns', title: 'Возвраты', kind: 'list', revision: '1' }
]

function schema(datasetId: string): FilterSchema {
  return {
    version: 1, datasetId, revision: '1',
    fields: [{
      key: `${datasetId}.title`, name: 'title', title: 'Название', type: 'string',
      multiple: false, operators: ['contains'], capabilities: rights, permissions: rights
    }]
  }
}

const provider: DatasetProvider = {
  async listDatasets() {
    return datasets
  },
  async getSchema(id) {
    return schema(id)
  }
}
const mapping = { 'orders.title': 'returns.title', 'returns.title': 'orders.title' } as const
const current = shallowRef(schema('orders'))
const query = shallowRef<Query>({
  scope: { ...context, dataset: 'orders', revision: '1' },
  applied: { logic: 'and', conditions: [] },
  select: ['orders.title'], sorting: [], pageIndex: 0, pageSize: 10
})

async function validate(next: Query, target: FilterSchema, signal: AbortSignal) {
  return !signal.aborted && next.scope.dataset === target.datasetId
    && next.select.every(key => target.fields.some(field => field.key === key && field.permissions.displayable))
}

function apply(next: Query, target: FilterSchema) {
  current.value = target
  query.value = next
}
</script>

<template>
  <div class="w-full max-w-md space-y-3">
    <B24DatasetSelector
      :context="context"
      :provider="provider"
      :query="query"
      :current="current"
      :mapping="mapping"
      :validate="validate"
      @apply="apply"
    />
    <p role="status">
      Активная колонка — {{ query.select[0] }}
    </p>
  </div>
</template>
