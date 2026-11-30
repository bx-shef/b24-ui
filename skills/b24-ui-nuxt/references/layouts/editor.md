# Раскладка редактора

Редактор форматированного текста на TipTap: панели инструментов, слэш-команды, упоминания, эмодзи, перетаскивание блоков.

## Когда использовать

- Заметки, протоколы встреч, CMS
- Описание задачи или записи с форматированием (для формы задачи — рецепт [task-form](../recipes/task-form.md))
- Любой ввод форматированного текста (JSON, HTML или Markdown)

## Дерево компонентов

```
B24Editor
├── B24EditorToolbar (fixed / bubble / floating)
├── B24EditorDragHandle
├── B24EditorSuggestionMenu
├── B24EditorMentionMenu
└── B24EditorEmojiMenu
```

## Простой редактор

```vue
<script setup lang="ts">
const value = ref(`# Протокол встречи

Начните писать…`)
</script>

<template>
  <B24Editor v-model="value" content-type="markdown" placeholder="Начните писать…" />
</template>
```

`content-type` — `json`, `html` или `markdown`; без него тип берётся по значению `v-model`.

## Панели инструментов

`B24EditorToolbar` получает `editor` из слота `B24Editor` и `items` — массив групп. У пункта `kind` — встроенное действие (`undo`, `redo`, `heading`, `bulletList`, `orderedList`, `mark`, `link` и др.), `items` — выпадающий список.

```vue
<script setup lang="ts">
import type { EditorToolbarItem } from '@bxshefby/b24ui-nuxt'

const items: EditorToolbarItem[][] = [[
  { kind: 'undo', icon: 'i-bx24-outline-undo', tooltip: { text: 'Отменить' } },
  { kind: 'redo', icon: 'i-bx24-outline-redo', tooltip: { text: 'Повторить' } }
], [{
  icon: 'i-bx24-editor-header',
  tooltip: { text: 'Заголовки' },
  content: { align: 'start' },
  items: [
    { kind: 'heading', level: 1, label: 'Заголовок 1' },
    { kind: 'heading', level: 2, label: 'Заголовок 2' }
  ]
}]]
</script>

<template>
  <B24Editor v-slot="{ editor }" v-model="value" content-type="markdown">
    <B24EditorToolbar :editor="editor" :items="items" />
  </B24Editor>
</template>
```

| `layout` | Где панель |
|---|---|
| `fixed` (по умолчанию) | Над текстом, всегда видна |
| `bubble` | Над выделенным текстом; `should-show` решает, когда показать |
| `floating` | У пустой строки |

## Меню и ручка блока

```vue
<template>
  <B24Editor v-slot="{ editor }" v-model="value">
    <B24EditorToolbar :editor="editor" :items="items" />
    <B24EditorSuggestionMenu :editor="editor" :items="suggestionItems" />
    <B24EditorMentionMenu :editor="editor" :items="mentionItems" />
    <B24EditorEmojiMenu :editor="editor" :items="emojiItems" />
    <B24EditorDragHandle :editor="editor" />
  </B24Editor>
</template>
```

- `B24EditorSuggestionMenu` — меню по `/` (блоки и форматирование).
- `B24EditorMentionMenu` — упоминания по `@` (люди, записи CRM).
- `B24EditorEmojiMenu` — эмодзи по `:`.
- `B24EditorDragHandle` — ручка у блока: перетаскивание и меню блока в слоте (`B24DropdownMenu`).

## Редактор документов

Список документов слева — [раскладка дашборда](dashboard.md):

```vue [layouts/editor.vue]
<template>
  <B24DashboardGroup>
    <B24DashboardSidebar collapsible resizable>
      <template #header>
        <B24Button icon="i-bx24-outline-plus-l" label="Новый документ" color="air-primary" block />
      </template>

      <template #default="{ collapsed }">
        <B24NavigationMenu :collapsed="collapsed" :items="documents" orientation="vertical" />
      </template>
    </B24DashboardSidebar>

    <slot />
  </B24DashboardGroup>
</template>
```

```vue [pages/editor/[id].vue]
<script setup lang="ts">
definePageMeta({ layout: 'editor' })

const value = ref('')
</script>

<template>
  <B24DashboardPanel>
    <template #header>
      <B24DashboardNavbar title="Документ">
        <template #right>
          <B24Button label="Сохранить" color="air-primary" />
        </template>
      </B24DashboardNavbar>
    </template>

    <template #body>
      <B24Container class="py-8">
        <B24Editor v-slot="{ editor }" v-model="value" content-type="markdown">
          <B24EditorToolbar :editor="editor" :items="items" />
          <B24EditorSuggestionMenu :editor="editor" :items="suggestionItems" />
          <B24EditorDragHandle :editor="editor" />
        </B24Editor>
      </B24Container>
    </template>
  </B24DashboardPanel>
</template>
```

Готовые проекты на этой раскладке — в каталоге шаблонов: MCP `b24-ui-list-templates` (подробности — `b24-ui-get-template`) или ресурс `resource://bitrix24-ui/templates`. Названия шаблонов берите оттуда, не по памяти.
