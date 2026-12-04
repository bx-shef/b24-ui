<script setup lang="ts">
import type { TreeItemSelectEvent } from 'reka-ui'
import type { TreeItem } from '@bxshefby/b24ui-nuxt'

const items: TreeItem[] = [
  {
    label: 'Отдел продаж/',
    defaultExpanded: true,
    children: [
      {
        label: 'Договоры/',
        children: [
          { label: 'Договор поставки.docx' },
          { label: 'Счёт 1045.pdf' }
        ]
      },
      {
        label: 'Отчёты/',
        defaultExpanded: true,
        children: [
          { label: 'План продаж.xlsx' },
          { label: 'Презентация.pptx' }
        ]
      }
    ]
  },
  { label: 'Регламент.docx' },
  { label: 'Логотип.png' }
]

const value = ref<(typeof items)>([])

function onSelect(e: TreeItemSelectEvent<TreeItem>) {
  if (e.detail.originalEvent.type === 'click') {
    e.preventDefault()
  }
}
</script>

<template>
  <B24Tree
    v-model="value"
    :as="{ link: 'div' }"
    :items="items"
    multiple
    propagate-select
    bubble-select
    @select="onSelect"
  >
    <template #item-leading="{ selected, indeterminate, handleSelect }">
      <B24Checkbox
        :model-value="indeterminate ? 'indeterminate' : selected"
        tabindex="-1"
        @change="handleSelect"
        @click.stop
      />
    </template>
  </B24Tree>
</template>
