<script setup lang="ts">
import type { TreeItem } from '@bxshefby/b24ui-nuxt'

const items = [
  {
    label: 'Отдел продаж/',
    id: 'sales',
    children: [
      {
        label: 'Договоры/',
        id: 'sales/contracts',
        children: [
          { label: 'Договор поставки.docx', icon: 'i-bx24-file-type-docx' },
          { label: 'Счёт 1045.pdf', icon: 'i-bx24-file-type-pdf' }
        ]
      },
      {
        label: 'Отчёты/',
        id: 'sales/reports',
        children: [
          { label: 'План продаж.xlsx', icon: 'i-bx24-file-type-xls' },
          { label: 'Презентация.pptx', icon: 'i-bx24-file-type-pptx' }
        ]
      }
    ]
  },
  { label: 'Регламент.docx', id: 'rules.docx', icon: 'i-bx24-file-type-docx' },
  { label: 'Логотип.png', id: 'logo.png', icon: 'i-bx24-file-type-img' }
] satisfies TreeItem[]

const expanded = ref(['sales', 'sales/contracts'])
</script>

<template>
  <B24Tree v-model:expanded="expanded" :items="items" :get-key="i => i.id" />
</template>
