<script setup lang="ts">
import type { EditorToolbarItem } from '@bxshefby/b24ui-nuxt'
import { TextAlign } from '@tiptap/extension-text-align'

const value = ref(`Эта панель инструментов показывает **все доступные параметры форматирования** со встроенными обработчиками. Попробуйте разные элементы управления в действии!

К тексту можно применить **жирный**, *курсив*, <u>подчёркнутый</u>, ~~зачёркнутый~~ и \`строчный код\`.
`)

const items: EditorToolbarItem[][] = [
  // Управление историей
  [
    {
      kind: 'undo',
      icon: 'i-bx24-outline-undo',
      tooltip: { text: 'Отменить' }
    },
    {
      kind: 'redo',
      icon: 'i-bx24-outline-redo',
      tooltip: { text: 'Повторить' }
    }
  ],
  // Типы блоков
  [
    {
      icon: 'i-bx24-editor-header',
      tooltip: { text: 'Заголовки' },
      content: { align: 'start' },
      items: [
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
        },
        {
          kind: 'heading',
          level: 4,
          label: 'Заголовок 4'
        }
      ]
    },
    {
      icon: 'i-bx24-outline-bulleted-list',
      tooltip: { text: 'Списки' },
      content: {
        align: 'start'
      },
      items: [
        {
          kind: 'bulletList',
          icon: 'i-bx24-outline-bulleted-list',
          label: 'Маркированный список'
        },
        {
          kind: 'orderedList',
          icon: 'i-bx24-outline-numbered-list',
          label: 'Нумерованный список'
        }
      ]
    },
    {
      kind: 'blockquote',
      icon: 'i-bx24-outline-quote',
      tooltip: { text: 'Цитата' }
    },
    {
      kind: 'codeBlock',
      icon: 'i-bx24-common-service-code',
      tooltip: { text: 'Блок кода' }
    },
    {
      kind: 'horizontalRule',
      icon: 'i-bx24-editor-hr',
      tooltip: { text: 'Горизонтальная линия' }
    }
  ],
  // Форматирование текста
  [
    {
      kind: 'mark',
      mark: 'bold',
      icon: 'i-bx24-outline-bold',
      tooltip: { text: 'Жирный' }
    },
    {
      kind: 'mark',
      mark: 'italic',
      icon: 'i-bx24-outline-italic',
      tooltip: { text: 'Курсив' }
    },
    {
      kind: 'mark',
      mark: 'underline',
      icon: 'i-bx24-outline-underline',
      tooltip: { text: 'Подчёркнутый' }
    },
    {
      kind: 'mark',
      mark: 'strike',
      icon: 'i-bx24-outline-strikethrough',
      tooltip: { text: 'Зачёркнутый' }
    },
    {
      kind: 'mark',
      mark: 'code',
      icon: 'i-bx24-outline-developer-resources',
      tooltip: { text: 'Код' }
    }
  ],
  // Ссылка
  [
    {
      kind: 'link',
      icon: 'i-bx24-outline-link',
      tooltip: { text: 'Ссылка' }
    }
  ],
  // Выравнивание текста
  [
    {
      icon: 'i-bx24-outline-align-justify',
      tooltip: { text: 'Выравнивание текста' },
      content: {
        align: 'end'
      },
      items: [
        {
          kind: 'textAlign',
          align: 'left',
          icon: 'i-bx24-outline-align-left',
          label: 'По левому краю'
        }, {
          kind: 'textAlign',
          align: 'center',
          icon: 'i-bx24-outline-align-center',
          label: 'По центру'
        }, {
          kind: 'textAlign',
          align: 'right',
          icon: 'i-bx24-outline-align-right',
          label: 'По правому краю'
        }, {
          kind: 'textAlign',
          align: 'justify',
          icon: 'i-bx24-outline-align-justify',
          label: 'По ширине'
        }
      ]
    }
  ]
]
</script>

<template>
  <B24Editor
    v-slot="{ editor }"
    v-model="value"
    content-type="markdown"
    :extensions="[TextAlign.configure({ types: ['heading', 'paragraph'] })]"
    class="w-full min-h-37 flex flex-col gap-4"
  >
    <B24EditorToolbar :editor="editor" :items="items" class="sm:px-8 overflow-x-auto bg-default" />
  </B24Editor>
</template>
