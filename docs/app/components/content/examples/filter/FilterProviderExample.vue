<script setup lang="ts">
import { ref } from 'vue'
import type { EntityOption, EntityProvider, FieldSchema } from '@bxshefby/b24ui-nuxt'

const scope = { memberId: 'demo', install: 'docs', user: 'guest', context: 'list', dataset: 'orders', revision: '1' }
const rights = { filterable: true, displayable: true, sortable: false, editable: false }
const field: FieldSchema = {
  key: 'order.company', name: 'COMPANY', title: 'Компания', type: 'entity', entityType: 'company',
  multiple: false, operators: ['='], capabilities: rights, permissions: rights
}
const selected = ref<EntityOption[]>([])
const companies = ['Север', 'Юг', 'Запад'].map((label, id) => ({ id: String(id + 1), label, entityType: 'company' }))
const provider: EntityProvider = {
  async listEntities(key, query, signal) {
    signal.throwIfAborted()
    if (key !== field.key) throw new Error('Неизвестное поле')
    const all = companies.filter(item => item.label.toLowerCase().includes(query.search.toLowerCase()))
    const start = (query.page - 1) * query.limit
    return { items: all.slice(start, start + query.limit), more: start + query.limit < all.length }
  }
}
</script>

<template>
  <div class="w-full min-w-0 space-y-3">
    <B24EntitySelector v-model="selected" :scope="scope" :field="field" :provider="provider" />
    <pre class="overflow-auto">{{ selected }}</pre>
  </div>
</template>
