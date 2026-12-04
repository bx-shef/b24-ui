<script setup lang="ts">
import type { EditorSuggestionMenuItem } from '@bxshefby/b24ui-nuxt'

const value = ref(`# Меню подсказок

Введите /, чтобы открыть меню подсказок и посмотреть доступные команды форматирования.`)

const items: EditorSuggestionMenuItem[][] = [
  [
    {
      type: 'label',
      label: 'Текст'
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
      label: 'Вставка'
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

// Безопасная для SSR функция, добавляющая меню в body (чтобы не было проблем с z-index в документации)
const appendToBody = import.meta.client ? () => document.body : undefined
</script>

<template>
  <B24Editor
    v-slot="{ editor }"
    v-model="value"
    content-type="markdown"
    placeholder="Введите / для команд..."
    class="w-full min-h-21"
  >
    <B24EditorSuggestionMenu :editor="editor" :items="items" :append-to="appendToBody" />
  </B24Editor>
</template>
