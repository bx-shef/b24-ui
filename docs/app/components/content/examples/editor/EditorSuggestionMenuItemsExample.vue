<script setup lang="ts">
import type { EditorSuggestionMenuItem } from '@bxshefby/b24ui-nuxt'

const value = ref(`Введите /, чтобы увидеть список команд.

Элементы можно настроить: добавить иконки, подписи и описания.`)

const items: EditorSuggestionMenuItem[][] = [
  [
    {
      type: 'label',
      label: 'Стили текста'
    },
    {
      kind: 'paragraph',
      label: 'Абзац',
      icon: 'i-bx24-outline-text'
    },
    {
      kind: 'heading',
      level: 1,
      label: 'Заголовок 1'
    },
    {
      kind: 'heading',
      level: 2,
      label: 'Заголовок 2'
    },
    {
      kind: 'heading',
      level: 3,
      label: 'Заголовок 3'
    }
  ],
  [
    {
      type: 'label',
      label: 'Списки'
    },
    {
      kind: 'bulletList',
      label: 'Маркированный список',
      icon: 'i-bx24-outline-bulleted-list'
    },
    {
      kind: 'orderedList',
      label: 'Нумерованный список',
      icon: 'i-bx24-outline-numbered-list'
    }
  ],
  [
    {
      type: 'label',
      label: 'Блоки'
    },
    {
      kind: 'blockquote',
      label: 'Цитата',
      icon: 'i-bx24-outline-quote'
    },
    {
      kind: 'codeBlock',
      label: 'Блок кода',
      icon: 'i-bx24-common-service-code'
    },
    {
      kind: 'horizontalRule',
      label: 'Разделитель',
      icon: 'i-bx24-editor-hr'
    }
  ]
]
</script>

<template>
  <B24Editor
    v-slot="{ editor }"
    v-model="value"
    content-type="markdown"
    placeholder="Введите / для команд..."
    class="w-full min-h-19"
  >
    <B24EditorSuggestionMenu :editor="editor" :items="items" />
  </B24Editor>
</template>
