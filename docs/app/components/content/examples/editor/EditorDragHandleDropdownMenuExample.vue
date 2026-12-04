<script setup lang="ts">
import { upperFirst } from 'scule'
import type { DropdownMenuItem } from '@bxshefby/b24ui-nuxt'
import { mapEditorItems } from '@bxshefby/b24ui-nuxt/utils/editor'
import type { Editor, JSONContent } from '@tiptap/vue-3'

const value = ref(`Наведите курсор на левую сторону, чтобы увидеть ручку перетаскивания и кнопку меню.

Нажмите на меню, чтобы увидеть действия с блоком. Попробуйте продублировать или удалить блок.`)

const selectedNode = ref<{ node: JSONContent, pos: number }>()

const items = (editor: Editor): DropdownMenuItem[][] => {
  if (!selectedNode.value?.node?.type) {
    return []
  }

  return mapEditorItems(editor, [
    [
      {
        type: 'label',
        label: upperFirst(selectedNode.value.node.type)
      },
      {
        label: 'Преобразовать в',
        icon: 'i-bx24-outline-repeat',
        children: [
          { kind: 'paragraph', label: 'Абзац', icon: 'i-bx24-outline-text' },
          { kind: 'heading', level: 1, label: 'Заголовок 1' },
          { kind: 'heading', level: 2, label: 'Заголовок 2' },
          { kind: 'heading', level: 3, label: 'Заголовок 3' },
          { kind: 'heading', level: 4, label: 'Заголовок 4' },
          { kind: 'bulletList', label: 'Маркированный список', icon: 'i-bx24-outline-bulleted-list' },
          { kind: 'orderedList', label: 'Нумерованный список', icon: 'i-bx24-outline-numbered-list' },
          { kind: 'blockquote', label: 'Цитата', icon: 'i-bx24-outline-quote' },
          { kind: 'codeBlock', label: 'Блок кода', icon: 'i-bx24-common-service-code' }
        ]
      },
      {
        kind: 'clearFormatting',
        pos: selectedNode.value?.pos,
        label: 'Сбросить форматирование',
        icon: 'i-bx24-outline-resume'
      }
    ],
    [
      {
        kind: 'duplicate',
        pos: selectedNode.value?.pos,
        label: 'Дублировать',
        icon: 'i-bx24-outline-copy'
      },
      {
        label: 'Копировать в буфер обмена',
        icon: 'i-bx24-crm-copy-file',
        onSelect: async () => {
          if (!selectedNode.value) return

          const pos = selectedNode.value.pos
          const node = editor.state.doc.nodeAt(pos)
          if (node) {
            await navigator.clipboard.writeText(node.textContent)
          }
        }
      }
    ],
    [
      {
        kind: 'moveUp',
        pos: selectedNode.value?.pos,
        label: 'Переместить вверх',
        icon: 'i-bx24-outline-arrow-top-l'
      },
      {
        kind: 'moveDown',
        pos: selectedNode.value?.pos,
        label: 'Переместить вниз',
        icon: 'i-bx24-outline-arrow-down-l'
      }
    ],
    [
      {
        kind: 'delete',
        pos: selectedNode.value?.pos,
        label: 'Удалить',
        icon: 'i-bx24-outline-trashcan'
      }
    ]
  ]) as DropdownMenuItem[][]
}
</script>

<template>
  <B24Editor
    v-slot="{ editor }"
    v-model="value"
    content-type="markdown"
    class="w-full min-h-19"
  >
    <B24EditorDragHandle v-slot="{ b24ui }" :editor="editor" @node-change="selectedNode = $event">
      <B24DropdownMenu
        v-slot="{ open }"
        :modal="false"
        :items="items(editor)"
        :content="{ side: 'left' }"
        :b24ui="{ content: 'w-48', label: 'text-xs' }"
        @update:open="editor.chain().setMeta('lockDragHandle', $event).run()"
      >
        <B24Button
          icon="i-bx24-outline-drag-l"
          color="air-tertiary"
          active-color="air-secondary"
          size="sm"
          :active="open"
          :class="b24ui.handle()"
        />
      </B24DropdownMenu>
    </B24EditorDragHandle>
  </B24Editor>
</template>
