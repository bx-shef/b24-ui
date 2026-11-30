<script setup lang="ts">
import type { TreeItem } from '@bxshefby/b24ui-nuxt'

const items = [
  {
    label: 'Отдел продаж/',
    defaultExpanded: true,
    slot: 'sales' as const,
    children: [
      {
        label: 'Договоры/',
        children: [
          { label: 'Договор поставки.docx', icon: 'i-bx24-file-type-docx' },
          { label: 'Счёт 1045.pdf', icon: 'i-bx24-file-type-pdf' }
        ]
      },
      {
        label: 'Отчёты/',
        defaultExpanded: true,
        children: [
          { label: 'План продаж.xlsx', icon: 'i-bx24-file-type-xls' },
          { label: 'Презентация.pptx', icon: 'i-bx24-file-type-pptx' }
        ]
      }
    ]
  },
  { label: 'Регламент.docx', icon: 'i-bx24-file-type-docx' },
  { label: 'Логотип.png', icon: 'i-bx24-file-type-img' }
] satisfies TreeItem[]
</script>

<template>
  <B24Tree :items="items">
    <template #sales="{ item }">
      <p class="italic font-(--ui-font-weight-bold)">
        {{ item.label }}
      </p>
    </template>
  </B24Tree>
</template>
