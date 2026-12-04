<script setup lang="ts">
import type { EditorToolbarItem } from '@bxshefby/b24ui-nuxt'
import EditorLinkPopover from './EditorLinkPopover.vue'

const value = ref(`Выделите текст и нажмите кнопку ссылки, чтобы добавить ссылку через собственный поповер.

Можно также изменять существующие ссылки, например [эту](https://b24-ui.bx-shef.by/).`)

const toolbarItems = [
  [
    {
      kind: 'mark',
      mark: 'bold',
      icon: 'i-bx24-outline-bold'
    },
    {
      kind: 'mark',
      mark: 'italic',
      icon: 'i-bx24-outline-italic'
    },
    {
      slot: 'link' as const
    }
  ]
] satisfies EditorToolbarItem[][]
</script>

<template>
  <B24Editor
    v-slot="{ editor }"
    v-model="value"
    content-type="markdown"
    class="w-full min-h-30 flex flex-col gap-4"
  >
    <B24EditorToolbar :editor="editor" :items="toolbarItems" class="sm:px-8">
      <template #link>
        <EditorLinkPopover :editor="editor" auto-open />
      </template>
    </B24EditorToolbar>
  </B24Editor>
</template>
