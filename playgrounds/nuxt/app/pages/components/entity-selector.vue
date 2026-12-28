<script setup lang="ts">
import { ref } from 'vue'
import B24EntitySelector from '../../../../../src/runtime/components/EntitySelector.vue'
import type { EntityOption, EntityProvider, FieldSchema } from '../../../../../src/runtime/types/filter'

const flags = { filterable: true, sortable: false, displayable: true, editable: false }
const scope = { user: 'qa', memberId: 'demo', context: 'company-demo', revision: '1', install: 'demo', dataset: 'demo' }
const fields: FieldSchema[] = ['user', 'contact', 'company', 'product'].map((entityType, i) => ({
  key: `demo.${entityType}`, name: entityType, entityType, type: 'entity', title: ['Сотрудники', 'Контакты', 'Компании', 'Товары'][i]!,
  validation: entityType === 'user' ? { allowDepartments: true, allowAll: true } : undefined,
  capabilities: flags, permissions: flags, operators: ['in'], multiple: true
}))
const selected = ref<Record<string, EntityOption[]>>({})
const provider: EntityProvider = {
  async listEntities(key, query, signal) {
    await new Promise(resolve => setTimeout(resolve, 250))
    signal.throwIfAborted()
    const entityType = fields.find(f => f.key === key)!.entityType!
    if (query.search === 'ошибка') throw new Error('QA')
    if (query.category === 'departments') {
      return { items: query.parent
        ? [{ ...query.parent, label: 'Отдел и подотделы', hasChildren: false, recursive: true }, { id: 1, entityType, label: 'Сотрудник QA' }]
        : [{ id: 'root', entityType: 'department', label: 'Демо-отдел', hasChildren: true }], more: false }
    }
    const rows: EntityOption[] = Array.from({ length: 23 }, (_, i) => ({ id: i, entityType, label: entityType + ' QA ' + (i + 1) }))
    if (entityType === 'user') rows.unshift({ entityType, id: 'all', all: true, label: 'Все сотрудники' })
    const filtered = rows.filter(item => item.label.toLowerCase().includes(query.search.toLowerCase()))
    const end = query.page * query.limit
    return { items: filtered.slice(end - query.limit, end), more: filtered.length > end }
  }
}
</script>

<template>
  <div class="grid gap-4 min-w-0">
    <B24EntitySelector
      v-for="item in fields"
      :key="item.key"
      v-model="selected[item.name]"
      :provider="provider"
      :field="item"
      :scope="scope"
      :departments="item.entityType === 'user'"
    />
  </div>
</template>
