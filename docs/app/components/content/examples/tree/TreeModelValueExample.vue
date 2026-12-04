<script setup lang="ts">
import type { TreeItem } from '@bxshefby/b24ui-nuxt'

const items: TreeItem[] = [
  {
    label: 'Отдел продаж/',
    defaultExpanded: true,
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
]

const value = ref()
</script>

<template>
  <B24Tree v-model="value" :items="items" />
</template>
