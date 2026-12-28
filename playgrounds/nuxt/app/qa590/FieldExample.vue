<script setup lang="ts">
import { ref } from 'vue'
import type { FieldSchema, FilterCondition } from '../../../../src/runtime/types/filter'

const flags = { filterable: true, sortable: false, displayable: true, editable: false }
const base = { capabilities: flags, permissions: flags, multiple: false }
const fields: FieldSchema[] = [
  { ...base, key: 'demo.title', name: 'title', title: 'Название', type: 'string', operators: ['=', 'empty', 'filled'] },
  { ...base, key: 'demo.sum', name: 'sum', title: 'Сумма', type: 'money', operators: ['=', 'between', '>', '<'], validation: { currencies: ['BYN', 'EUR'], min: '0' } },
  { ...base, key: 'demo.when', name: 'when', title: 'Дата завершения', type: 'datetime', operators: ['='] },
  { ...base, key: 'demo.flag', name: 'flag', title: 'Подтверждено', type: 'boolean', operators: ['='] },
  { ...base, key: 'demo.region', name: 'region', title: 'Регион', type: 'enum', multiple: true, operators: ['in'], options: [{ label: 'Север', value: 0 }, { label: 'Юг', value: 1 }] },
  { ...base, key: 'demo.extra', name: 'extra', title: 'Внешнее поле', type: 'unknown', operators: [], reason: 'Источник не поддерживает фильтрацию' }
]
const draft = ref<Record<string, FilterCondition | undefined>>({
  'demo.sum': { field: 'demo.sum', operator: 'between', value: { from: { amount: '0', currency: 'BYN' }, to: { amount: '1234.56', currency: 'BYN' } } },
  'demo.when': { field: 'demo.when', operator: '=', value: { period: 'thisWeek', timezone: 'Europe/Minsk' } },
  'demo.region': { field: 'demo.region', operator: 'in', value: [0] }
})
</script>

<template>
  <div class="grid gap-4 w-full max-w-xl">
    <B24FilterField v-for="item in fields" :key="item.key" v-model="draft[item.key]" :field="item" timezone="Europe/Minsk" />
  </div>
</template>
