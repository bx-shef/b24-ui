<script setup lang="ts">
import type { TreeItem } from '@bxshefby/b24ui-nuxt'
import { useSortable } from '@vueuse/integrations/useSortable'

const items = shallowRef<TreeItem[]>([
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
])

function flatten(items: TreeItem[], parent = items): { item: TreeItem, parent: TreeItem[], index: number }[] {
  return items.flatMap((item, index) => [
    { item, parent, index },
    ...(item.children?.length && item.defaultExpanded ? flatten(item.children, item.children) : [])
  ])
}

function moveItem(oldIndex: number, newIndex: number) {
  if (oldIndex === newIndex) return

  const flat = flatten(items.value)
  const source = flat[oldIndex]
  const target = flat[newIndex]

  if (!source || !target) return

  const [moved] = source.parent.splice(source.index, 1)
  if (!moved) return

  const updatedFlat = flatten(items.value)
  const updatedTarget = updatedFlat.find(({ item }) => item === target.item)
  if (!updatedTarget) return

  const insertIndex = oldIndex < newIndex ? updatedTarget.index + 1 : updatedTarget.index
  updatedTarget.parent.splice(insertIndex, 0, moved)
}

const tree = useTemplateRef<HTMLElement>('tree')

useSortable(tree, items, {
  animation: 150,
  ghostClass: 'opacity-50',
  onUpdate: (e: any) => moveItem(e.oldIndex, e.newIndex)
})
</script>

<template>
  <B24Tree ref="tree" :nested="false" :unmount-on-hide="false" :items="items" />
</template>
