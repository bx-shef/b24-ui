<script setup lang="ts">
const data = [
  { name: 'Интеграция с CRM', owner: 'Отдел продаж' },
  { name: 'Еженедельный отчёт по заявкам', owner: 'Служба поддержки' }
]
const columns = [
  { accessorKey: 'name', header: 'Задача', size: 240 },
  { accessorKey: 'owner', header: 'Ответственный', size: 180 }
]
</script>

<template>
  <B24Table
    :data="data"
    :columns="columns"
    :default-column="{ enableResizing: true, minSize: 80 }"
    :b24ui="{ base: 'table-fixed', td: 'truncate' }"
    class="w-full"
  />
</template>
