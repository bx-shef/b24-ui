<script setup lang="ts">
import type { EditorCustomHandlers, EditorToolbarItem, EditorSuggestionMenuItem, EditorMentionMenuItem, EditorEmojiMenuItem, DropdownMenuItem } from '@bxshefby/b24ui-nuxt'
import type { Editor, JSONContent } from '@tiptap/vue-3'
import { upperFirst } from 'scule'
import { mapEditorItems } from '@bxshefby/b24ui-nuxt/utils/editor'
import { Emoji, gitHubEmojis } from '@tiptap/extension-emoji'
import { TextAlign } from '@tiptap/extension-text-align'
import { CodeBlockShiki } from 'tiptap-extension-code-block-shiki'
import { ImageUpload } from './EditorImageUploadExtension'
import EditorLinkPopover from './EditorLinkPopover.vue'

const value = ref(`# Создание современных интерфейсов с Bitrix24 UI

Добро пожаловать в **Bitrix24 UI Editor** — мощный редактор форматированного текста на основе [TipTap](https://tiptap.dev). Он сочетает *гибкость* и простоту использования, поэтому создавать контент легко.

![Placeholder](https://b24-ui.bx-shef.by/assets/demo/b24rich_new.png)

## Богатые возможности форматирования

Редактор поддерживает всё привычное форматирование текста: **жирный**, *курсив*, <u>подчёркнутый</u>, ~~зачёркнутый~~ и \`строчный код\`. Их можно сочетать, например **_жирный курсив_**.

### Интерактивные возможности

Попробуйте эти возможности:

- **Всплывающее меню** — выделите текст, чтобы появились параметры форматирования
- **Слэш-команды** — введите \`/\` для быстрого доступа к блокам и форматированию
- **Упоминания** — используйте \`@\`, чтобы отметить людей или сущности
- **Выбор эмодзи** — введите \`:\` и название эмодзи, например :smile:
- **Перетаскивание** — наведите курсор на блок, чтобы увидеть ручку перетаскивания

> **Совет:** используйте сочетания клавиш, например Cmd/Ctrl + B для жирного, Cmd/Ctrl + I для курсива и другие!

### Расширенные возможности

1. **Собственные расширения** — добавляйте свои расширения TipTap без лишних усилий
2. **Разные типы содержимого** — поддержка JSON, HTML и Markdown
3. **Настраиваемые панели инструментов** — раскладки fixed, bubble и floating
4. **Интеграция с темами** — полностью оформлен системой тем Bitrix24 UI

#### Блоки кода

Подходит для технической документации:

\`\`\`vue
<template>
  <B24Editor v-model="value" content-type="markdown" />
</template>
\`\`\`

---

Строите ли вы блог, сайт документации или систему управления контентом, Bitrix24 UI Editor даёт всё необходимое для профессиональной работы с текстом. Загляните на [b24-ui.bx-shef.by](https://b24-ui.bx-shef.by/), чтобы познакомиться с другими компонентами.`)

const customHandlers = {
  imageUpload: {
    canExecute: (editor: Editor) => editor.can().insertContent({ type: 'imageUpload' }),
    execute: (editor: Editor) => editor.chain().focus().insertContent({ type: 'imageUpload' }),
    isActive: (editor: Editor) => editor.isActive('imageUpload'),
    isDisabled: undefined
  }
} satisfies EditorCustomHandlers

const fixedToolbarItems = [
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
        }, {
          kind: 'heading',
          level: 3,
          label: 'Заголовок 3'
        }, {
          kind: 'heading',
          level: 4,
          label: 'Заголовок 4'
        }
      ]
    },
    {
      icon: 'i-bx24-outline-bulleted-list',
      tooltip: { text: 'Списки' },
      content: { align: 'start' },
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
    }
  ],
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
  [
    {
      slot: 'link' as const,
      icon: 'i-bx24-outline-link'
    },
    {
      kind: 'imageUpload',
      icon: 'i-bx24-outline-image',
      tooltip: { text: 'Изображение' }
    }
  ],
  [
    {
      icon: 'i-bx24-outline-align-justify',
      tooltip: { text: 'Выравнивание текста' },
      content: { align: 'end' },
      items: [
        {
          kind: 'textAlign',
          align: 'left',
          icon: 'i-bx24-outline-align-left',
          label: 'По левому краю'
        },
        {
          kind: 'textAlign',
          align: 'center',
          icon: 'i-bx24-outline-align-center',
          label: 'По центру'
        },
        {
          kind: 'textAlign',
          align: 'right',
          icon: 'i-bx24-outline-align-right',
          label: 'По правому краю'
        },
        {
          kind: 'textAlign',
          align: 'justify',
          icon: 'i-bx24-outline-align-justify',
          label: 'По ширине'
        }
      ]
    }
  ]
] satisfies EditorToolbarItem<typeof customHandlers>[][]

const bubbleToolbarItems = computed(() => [
  [
    {
      label: 'Преобразовать в',
      useDropdown: true,
      activeColor: 'air-secondary-no-accent',
      tooltip: { text: 'Преобразовать в' },
      content: { align: 'start' },
      b24ui: { label: 'text-xs' },
      items: [
        {
          type: 'label',
          label: 'Преобразовать в'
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
        },
        {
          kind: 'heading',
          level: 4,
          label: 'Заголовок 4'
        },
        {
          kind: 'bulletList',
          icon: 'i-bx24-outline-bulleted-list',
          label: 'Маркированный список'
        },
        {
          kind: 'orderedList',
          icon: 'i-bx24-outline-numbered-list',
          label: 'Нумерованный список'
        },
        {
          kind: 'blockquote',
          icon: 'i-bx24-outline-quote',
          label: 'Цитата'
        },
        {
          kind: 'codeBlock',
          icon: 'i-bx24-common-service-code',
          label: 'Блок кода'
        }
      ]
    }
  ],
  [
    {
      kind: 'mark',
      mark: 'bold',
      icon: 'i-bx24-outline-bold',
      tooltip: { text: 'Жирный' }
    }, {
      kind: 'mark',
      mark: 'italic',
      icon: 'i-bx24-outline-italic',
      tooltip: { text: 'Курсив' }
    }, {
      kind: 'mark',
      mark: 'underline',
      icon: 'i-bx24-outline-underline',
      tooltip: { text: 'Подчёркнутый' }
    }, {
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
  [
    {
      slot: 'link' as const,
      icon: 'i-bx24-outline-link'
    },
    {
      kind: 'imageUpload',
      icon: 'i-bx24-outline-image',
      tooltip: { text: 'Изображение' }
    }
  ],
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
        },
        {
          kind: 'textAlign',
          align: 'center',
          icon: 'i-bx24-outline-align-center',
          label: 'По центру'
        },
        {
          kind: 'textAlign',
          align: 'right',
          icon: 'i-bx24-outline-align-right',
          label: 'По правому краю'
        },
        {
          kind: 'textAlign',
          align: 'justify',
          icon: 'i-bx24-outline-align-justify',
          label: 'По ширине'
        }
      ]
    }
  ]
] satisfies EditorToolbarItem<typeof customHandlers>[][])

const imageToolbarItems = (editor: Editor): EditorToolbarItem[][] => {
  const node = editor.state.doc.nodeAt(editor.state.selection.from)

  return [
    [
      {
        icon: 'i-bx24-outline-download',
        to: node?.attrs?.src,
        download: true,
        tooltip: { text: 'Скачать' }
      },
      {
        icon: 'i-bx24-outline-refresh',
        tooltip: { text: 'Заменить' },
        onClick: () => {
          const { state } = editor
          const { selection } = state

          const pos = selection.from
          const node = state.doc.nodeAt(pos)

          if (node && node.type.name === 'image') {
            editor.chain().focus().deleteRange({ from: pos, to: pos + node.nodeSize }).insertContentAt(pos, { type: 'imageUpload' }).run()
          }
        }
      }
    ],
    [
      {
        icon: 'i-bx24-outline-trashcan',
        tooltip: { text: 'Удалить' },
        onClick: () => {
          const { state } = editor
          const { selection } = state

          const pos = selection.from
          const node = state.doc.nodeAt(pos)

          if (node && node.type.name === 'image') {
            editor.chain().focus().deleteRange({ from: pos, to: pos + node.nodeSize }).run()
          }
        }
      }
    ]
  ]
}

const selectedNode = ref<{ node: JSONContent, pos: number }>()

const handleItems = (editor: Editor): DropdownMenuItem[][] => {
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
  ], customHandlers) as DropdownMenuItem[][]
}

const suggestionItems = [
  [
    {
      type: 'label',
      label: 'Стиль'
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
    }
  ],
  [
    {
      type: 'label',
      label: 'Вставка'
    },
    {
      kind: 'mention',
      label: 'Упоминание',
      icon: 'i-bx24-outline-mention'
    },
    {
      kind: 'emoji',
      label: 'Эмодзи',
      icon: 'i-bx24-outline-smile'
    },
    {
      kind: 'imageUpload',
      label: 'Изображение',
      icon: 'i-bx24-outline-image'
    },
    {
      kind: 'horizontalRule',
      label: 'Горизонтальная линия',
      icon: 'i-bx24-editor-hr'
    }
  ]
] satisfies EditorSuggestionMenuItem<typeof customHandlers>[][]

const mentionItems: EditorMentionMenuItem[] = [
  {
    label: 'bitrix24',
    avatar: { src: 'https://github.com/bitrix24.png', loading: 'lazy' as const }
  },
  {
    label: 'Сотрудник',
    avatar: { src: '/b24ui/avatar/employee.png', loading: 'lazy' as const }
  },
  {
    label: 'Ассистент',
    avatar: { src: '/b24ui/avatar/assistant.png', loading: 'lazy' as const }
  }
]

const emojiItems: EditorEmojiMenuItem[] = gitHubEmojis.filter(emoji => !emoji.name.startsWith('regional_indicator_'))
</script>

<template>
  <B24Editor
    v-slot="{ editor, handlers }"
    v-model="value"
    content-type="markdown"
    :extensions="[
      Emoji,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      ImageUpload,
      CodeBlockShiki.configure({
        defaultTheme: 'material-theme',
        themes: {
          light: 'material-theme-lighter',
          dark: 'material-theme-palenight'
        }
      })
    ]"
    :handlers="customHandlers"
    placeholder="Пишите, введите «/» для команд..."
    :b24ui="{ base: 'p-8 sm:px-16 py-24' }"
    class="w-full h-176 overflow-y-auto scrollbar-thin"
  >
    <B24EditorToolbar
      :editor="editor"
      :items="fixedToolbarItems"
      class="border-b border-(--ui-color-design-tinted-na-stroke) absolute top-0 inset-x-0 px-8 me-2 sm:px-16 py-2 z-20 bg-default overflow-x-auto rounded-t-md"
    >
      <template #link>
        <EditorLinkPopover :editor="editor" auto-open />
      </template>
    </B24EditorToolbar>

    <B24EditorToolbar
      :editor="editor"
      :items="bubbleToolbarItems"
      layout="bubble"
      :should-show="({ editor, view, state }) => {
        if (editor.isActive('imageUpload') || editor.isActive('image')) {
          return false
        }
        const { selection } = state
        return view.hasFocus() && !selection.empty
      }"
    >
      <template #link>
        <EditorLinkPopover :editor="editor" />
      </template>
    </B24EditorToolbar>

    <B24EditorToolbar
      :editor="editor"
      :items="imageToolbarItems(editor)"
      layout="bubble"
      :should-show="({ editor, view }) => {
        return editor.isActive('image') && view.hasFocus()
      }"
    />

    <B24EditorSuggestionMenu :editor="editor" :items="suggestionItems" />

    <B24EditorMentionMenu :editor="editor" :items="mentionItems" />

    <B24EditorEmojiMenu :editor="editor" :items="emojiItems" />

    <B24EditorDragHandle v-slot="{ b24ui, onClick }" :editor="editor" @node-change="selectedNode = $event">
      <B24Button
        icon="i-bx24-outline-plus-l"
        color="air-tertiary"
        size="sm"
        :class="b24ui.handle()"
        @click="(e) => {
          e.stopPropagation()

          const selected = onClick()
          handlers.suggestion?.execute(editor, { pos: selected?.pos }).run()
        }"
      />

      <B24DropdownMenu
        v-slot="{ open }"
        :modal="false"
        :items="handleItems(editor)"
        :content="{ side: 'left' }"
        :b24ui="{ content: 'w-48', label: 'text-xs' }"
        @update:open="editor.chain().setMeta('lockDragHandle', $event).run()"
      >
        <B24Button
          color="air-tertiary"
          size="sm"
          icon="i-bx24-outline-drag-l"
          :active="open"
          :class="b24ui.handle()"
        />
      </B24DropdownMenu>
    </B24EditorDragHandle>
  </B24Editor>
</template>

<style>
html.dark .tiptap .shiki,
html.dark .tiptap .shiki span {
  color: var(--shiki-dark) !important;
  background-color: transparent !important;
}

html.dark .tiptap .shiki {
  background-color: var(--ui-color-g-plastic-bluish-bg) !important;
}
</style>
