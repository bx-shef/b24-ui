<script setup lang="ts">
import { upperFirst } from 'scule'
import type { EditorToolbarItem, EditorMentionMenuItem, EditorEmojiMenuItem, DropdownMenuItem, EditorSuggestionMenuItem, EditorCustomHandlers } from '@bxshefby/b24ui-nuxt'
import type { JSONContent } from '@tiptap/vue-3'
import { mapEditorItems } from '@bxshefby/b24ui-nuxt/utils/editor'
import { Emoji, gitHubEmojis } from '@tiptap/extension-emoji'
import { TextAlign } from '@tiptap/extension-text-align'
import { ImageUpload } from '../../components/editor/EditorImageUploadExtension'
import EditorLinkPopover from '../../components/editor/EditorLinkPopover.vue'

const content = ref(`# Bitrix24 UI: A Modern UI Library

Welcome to **Bitrix24 UI**, a comprehensive UI library for *Bitrix24* applications.
Built with [Tailwind CSS](https://tailwindcss.com) and [Reka UI](https://reka-ui.com), it provides a complete set of components for building beautiful interfaces.

![Placeholder](https://bitrix24.github.io/b24ui/assets/demo/b24rich_new.png)

## Key Features

Bitrix24 UI combines the best of modern web development

- **Fully typed** with TypeScript support
- *Customizable* theme system with semantic colors
- <u>Accessible</u> components following ARIA guidelines
- Built on top of \`Reka UI\` primitives
- Support for ~~legacy browsers~~ modern standards

### Getting Started

Install Bitrix24 UI in your project with the following command:

\`\`\`
npx nuxi@latest module add @bxshefby/b24ui-nuxt
\`\`\`

> *Bitrix24 UI is designed to be intuitive and easy to use, whether you're building a simple landing page or a complex application.*

### Component Categories

1. Layout components (Container, Card, Accordion)
2. Form components (Input, Select, Checkbox)
3. Navigation (Navbar, Sidebar, Breadcrumb)
4. Feedback (Alert, Toast, Modal)

#### Code Example

Here's a simple example using the \`Button\` component:

\`\`\`
<template>
  <B24Button color="air-primary-alert">
    Click me
  </B24Button>
</template>
\`\`\`

---

## Advanced Features

Powerful capabilities for modern applications

- Dark mode support out of the box
- Keyboard shortcuts for improved accessibility
- Nested lists support:
  - With multiple levels
  - And proper spacing

Whether you're working on a personal project or building an enterprise application, Bitrix24 UI provides all the tools you need to create stunning user interfaces quickly and efficiently. The library is constantly evolving with new components and improvements based on community feedback.

Visit our [documentation](https://bitrix24.github.io/b24ui/) to learn more and explore all available components.
`)

const customHandlers = {
  imageUpload: {
    canExecute: (editor: any) => editor.can().insertContent({ type: 'imageUpload' }),
    execute: (editor: any) => editor.chain().focus().insertContent({ type: 'imageUpload' }),
    isActive: (editor: any) => editor.isActive('imageUpload'),
    isDisabled: undefined
  }
} satisfies EditorCustomHandlers

const toolbarItems = computed(() => [
  [
    {
      kind: 'undo',
      icon: 'i-bx24-outline-undo',
      tooltip: { text: 'Undo' }
    },
    {
      kind: 'redo',
      icon: 'i-bx24-outline-redo',
      tooltip: { text: 'Redo' }
    }
  ],
  [
    {
      kind: 'suggestion',
      icon: 'i-bx24-outline-task-list'
    },
    {
      kind: 'mention',
      icon: 'i-bx24-outline-mention'
    },
    {
      kind: 'emoji',
      icon: 'i-bx24-outline-smile'
    }
  ],
  [
    {
      icon: 'i-bx24-editor-header',
      tooltip: { text: 'Headings' },
      items: [
        {
          kind: 'heading',
          level: 1,
          label: 'Heading 1'
        }, {
          kind: 'heading',
          level: 2,
          label: 'Heading 2'
        }, {
          kind: 'heading',
          level: 3,
          label: 'Heading 3'
        }, {
          kind: 'heading',
          level: 4,
          label: 'Heading 4'
        }, {
          kind: 'heading',
          level: 5,
          label: 'Heading 5'
        }, {
          kind: 'heading',
          level: 6,
          label: 'Heading 6'
        }
      ]
    },
    {
      icon: 'i-bx24-outline-bulleted-list',
      tooltip: { text: 'Lists' },
      items: [
        {
          kind: 'bulletList',
          icon: 'i-bx24-outline-bulleted-list',
          label: 'Bullet List'
        }, {
          kind: 'orderedList',
          icon: 'i-bx24-outline-numbered-list',
          label: 'Ordered List'
        }
      ]
    },
    {
      kind: 'blockquote',
      icon: 'i-bx24-outline-quote',
      tooltip: { text: 'Blockquote' }
    },
    {
      kind: 'codeBlock',
      icon: 'i-bx24-common-service-code',
      tooltip: { text: 'Code Block' }
    },
    {
      kind: 'horizontalRule',
      icon: 'i-bx24-editor-hr',
      tooltip: { text: 'Horizontal Rule' }
    },
    {
      kind: 'paragraph',
      icon: 'i-bx24-outline-text',
      tooltip: { text: 'Paragraph' }
    }
  ],
  [
    {
      kind: 'mark',
      mark: 'bold',
      icon: 'i-bx24-outline-bold',
      tooltip: { text: 'Bold' }
    },
    {
      kind: 'mark',
      mark: 'italic',
      icon: 'i-bx24-outline-italic',
      tooltip: { text: 'Italic' }
    },
    {
      kind: 'mark',
      mark: 'underline',
      icon: 'i-bx24-outline-underline',
      tooltip: { text: 'Underline' }
    },
    {
      kind: 'mark',
      mark: 'strike',
      icon: 'i-bx24-outline-strikethrough',
      tooltip: { text: 'Strikethrough' }
    },
    {
      kind: 'mark',
      mark: 'code',
      icon: 'i-bx24-outline-developer-resources',
      tooltip: { text: 'Code' }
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
      tooltip: { text: 'Image' }
    }
  ],
  [
    {
      icon: 'i-bx24-outline-align-justify',
      tooltip: { text: 'Text Align' },
      content: { align: 'end' },
      items: [
        {
          kind: 'textAlign',
          align: 'left',
          icon: 'i-bx24-outline-align-left',
          label: 'Align Left'
        },
        {
          kind: 'textAlign',
          align: 'center',
          icon: 'i-bx24-outline-align-center',
          label: 'Align Center'
        },
        {
          kind: 'textAlign',
          align: 'right',
          icon: 'i-bx24-outline-align-right',
          label: 'Align Right'
        },
        {
          kind: 'textAlign',
          align: 'justify',
          icon: 'i-bx24-outline-align-justify',
          label: 'Align Justify'
        }
      ]
    }
  ]
] satisfies EditorToolbarItem<typeof customHandlers>[][])

const imageToolbarItems = (editor: any): EditorToolbarItem<typeof customHandlers>[][] => {
  const node = editor.state.doc.nodeAt(editor.state.selection.from)

  return [[{
    icon: 'i-bx24-outline-download',
    to: node?.attrs?.src,
    download: true,
    tooltip: { text: 'Download' }
  }, {
    icon: 'i-bx24-outline-refresh',
    tooltip: { text: 'Replace' },
    onClick: () => {
      const { state } = editor
      const { selection } = state

      const pos = selection.from
      const node = state.doc.nodeAt(pos)

      if (node && node.type.name === 'image') {
        editor.chain().focus().deleteRange({ from: pos, to: pos + node.nodeSize }).insertContentAt(pos, { type: 'imageUpload' }).run()
      }
    }
  }], [{
    icon: 'i-bx24-outline-trashcan',
    tooltip: { text: 'Delete' },
    onClick: () => {
      const { state } = editor
      const { selection } = state

      const pos = selection.from
      const node = state.doc.nodeAt(pos)

      if (node && node.type.name === 'image') {
        editor.chain().focus().deleteRange({ from: pos, to: pos + node.nodeSize }).run()
      }
    }
  }]]
}

const selectedNode = ref<{ node: JSONContent, pos: number }>()

const handleItems = (editor: any): DropdownMenuItem[][] => {
  if (!selectedNode.value?.node?.type) {
    return []
  }

  return mapEditorItems(editor, [[
    {
      type: 'label',
      label: upperFirst(selectedNode.value.node.type)
    },
    {
      label: 'Turn into',
      icon: 'i-bx24-outline-repeat',
      children: [
        { kind: 'paragraph', label: 'Paragraph', icon: 'i-bx24-outline-text' },
        { kind: 'heading', level: 1, label: 'Heading 1' },
        { kind: 'heading', level: 2, label: 'Heading 2' },
        { kind: 'heading', level: 3, label: 'Heading 3' },
        { kind: 'heading', level: 4, label: 'Heading 4' },
        { kind: 'bulletList', label: 'Bullet List', icon: 'i-bx24-outline-bulleted-list' },
        { kind: 'orderedList', label: 'Ordered List', icon: 'i-bx24-outline-numbered-list' },
        { kind: 'blockquote', label: 'Blockquote', icon: 'i-bx24-outline-quote' },
        { kind: 'codeBlock', label: 'Code Block', icon: 'i-bx24-common-service-code' }
      ]
    },
    {
      kind: 'clearFormatting',
      pos: selectedNode.value?.pos,
      label: 'Reset formatting',
      icon: 'i-bx24-outline-resume'
    }
  ], [
    {
      kind: 'duplicate',
      pos: selectedNode.value?.pos,
      label: 'Duplicate',
      icon: 'i-bx24-outline-copy'
    },
    {
      label: 'Copy to clipboard',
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
  ], [
    {
      kind: 'moveUp',
      pos: selectedNode.value?.pos,
      label: 'Move up',
      icon: 'i-bx24-outline-arrow-top-l'
    },
    {
      kind: 'moveDown',
      pos: selectedNode.value?.pos,
      label: 'Move down',
      icon: 'i-bx24-outline-arrow-down-l'
    }
  ], [
    {
      kind: 'delete',
      pos: selectedNode.value?.pos,
      label: 'Delete',
      icon: 'i-bx24-outline-trashcan'
    }
  ]], customHandlers) as DropdownMenuItem[][]
}

const suggestionItems = [
  [
    {
      type: 'label',
      label: 'Style'
    },
    {
      kind: 'paragraph',
      label: 'Paragraph',
      icon: 'i-bx24-outline-text'
    },
    {
      kind: 'heading',
      level: 1,
      label: 'Heading 1'
    },
    {
      kind: 'heading',
      level: 2,
      label: 'Heading 2'
    },
    {
      kind: 'heading',
      level: 3,
      label: 'Heading 3'
    },
    {
      kind: 'bulletList',
      label: 'Bullet List',
      icon: 'i-bx24-outline-bulleted-list'
    },
    {
      kind: 'orderedList',
      label: 'Numbered List',
      icon: 'i-bx24-outline-numbered-list'
    },
    {
      kind: 'blockquote',
      label: 'Blockquote',
      icon: 'i-bx24-outline-quote'
    },
    {
      kind: 'codeBlock',
      label: 'Code Block',
      icon: 'i-bx24-common-service-code'
    }
  ],
  [
    {
      type: 'label',
      label: 'Insert'
    },
    {
      kind: 'mention',
      label: 'Mention',
      icon: 'i-bx24-outline-mention'
    }, {
      kind: 'emoji',
      label: 'Emoji',
      icon: 'i-bx24-outline-smile'
    }, {
      kind: 'imageUpload',
      label: 'Image',
      icon: 'i-bx24-outline-image'
    }, {
      kind: 'horizontalRule',
      label: 'Horizontal Rule',
      icon: 'i-bx24-editor-hr'
    }
  ]
] satisfies EditorSuggestionMenuItem<typeof customHandlers>[][]

const mentionItems: EditorMentionMenuItem[] = [
  {
    label: 'bitrix24',
    avatar: { src: 'https://github.com/bitrix24.png' }
  },
  {
    label: 'Employee',
    avatar: { src: '/avatar/employee.png' }
  },
  {
    label: 'Assistant',
    avatar: { src: '/avatar/assistant.png' }
  }
]

const emojiItems: EditorEmojiMenuItem[] = gitHubEmojis.filter(emoji => !emoji.name.startsWith('regional_indicator_'))
</script>

<template>
  <PlaygroundPage>
    <B24Editor
      v-slot="{ editor, handlers }"
      v-model="content"
      :extensions="[
        Emoji,
        ImageUpload,
        TextAlign.configure({
          types: ['heading', 'paragraph']
        })
      ]"
      :handlers="customHandlers"
      content-type="markdown"
      autofocus
      placeholder="Write, type '/' for commands..."
      :b24ui="{ base: 'p-8 sm:px-16' }"
      class="w-full h-[calc(100vh-var(--b24ui-header-height)-56px)] lg:h-[calc(100vh-var(--b24ui-header-height)-100px)] overflow-y-auto scrollbar-thin scrollbar-transparent"
    >
      <B24EditorToolbar
        :editor="editor"
        :items="toolbarItems"
        class="overflow-x-auto mx-auto sticky z-100 top-0 backdrop-blur-3xl bg-(--ui-color-bg-content-primary) border border-(--ui-color-divider-default) rounded-md p-1 edge-dark:bg-(--ui-color-leftmenu-bg-overlayed) edge-light:bg-(--ui-color-base-white-fixed) shadow-sm"
      >
        <template #link>
          <EditorLinkPopover :editor="editor" auto-open />
        </template>
      </B24EditorToolbar>
      <B24EditorToolbar
        :editor="editor"
        :items="toolbarItems"
        layout="bubble"
        :b24ui="{ base: 'edge-dark:bg-(--ui-color-leftmenu-bg-overlayed) edge-light:bg-(--ui-color-base-white-fixed) shadow-sm' }"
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
        :b24ui="{ base: 'edge-dark:bg-(--ui-color-leftmenu-bg-overlayed) edge-light:bg-(--ui-color-base-white-fixed) shadow-sm' }"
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
          variant="ghost"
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
  </PlaygroundPage>
</template>
