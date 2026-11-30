<script setup lang="ts">
import type { TreeItemSelectEvent } from 'reka-ui'
import type { TreeItem } from '@bxshefby/b24ui-nuxt'

const items: TreeItem[] = [
  {
    label: 'Отдел продаж/',
    defaultExpanded: true,
    onSelect: (e: Event) => {
      e.preventDefault()
    },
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

function onSelect(e: TreeItemSelectEvent<TreeItem>) {
  if (e.detail.originalEvent.type === 'click') {
    e.preventDefault()
  }
}
</script>

<template>
  <B24Tree :items="items" @select="onSelect" />
</template>
