<script lang="ts">
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/editor-suggestion-menu'
import type { EditorMenuOptions } from '../composables/useEditorMenu'
import type { IconProp } from '../types/icons'
import type { EditorItem, EditorCustomHandlers } from '../types/editor'
import type { ComponentConfig } from '../types/tv'

type EditorSuggestionMenu = ComponentConfig<typeof theme, AppConfig, 'editorSuggestionMenu'>

type EditorSuggestionMenuLabelItem = {
  type: 'label'
  label: string
  class?: any
  [key: string]: any
}

type EditorSuggestionMenuSeparatorItem = {
  type: 'separator'
  class?: any
  [key: string]: any
}

type EditorSuggestionMenuActionItem<H extends EditorCustomHandlers = EditorCustomHandlers> = {
  type?: never
  label: string
  description?: string
  /**
   * @IconComponent
   */
  icon?: IconProp
  disabled?: boolean
  class?: any
  [key: string]: any
} & EditorItem<H>

export type EditorSuggestionMenuItem<H extends EditorCustomHandlers = EditorCustomHandlers>
  = | EditorSuggestionMenuLabelItem
    | EditorSuggestionMenuSeparatorItem
    | EditorSuggestionMenuActionItem<H>

export interface EditorSuggestionMenuProps<T extends EditorSuggestionMenuItem = EditorSuggestionMenuItem> extends Partial<Pick<EditorMenuOptions<T>, 'editor' | 'char' | 'pluginKey' | 'filterFields' | 'limit' | 'options' | 'suggestion' | 'appendTo'>> {
  /**
   * @defaultValue 'md'
   */
  size?: EditorSuggestionMenu['variants']['size']
  items?: T[] | T[][]
  class?: any
  b24ui?: EditorSuggestionMenu['slots']
}
</script>

<script setup lang="ts" generic="T extends EditorSuggestionMenuItem">
import { safeIcon } from '../utils'
import { computed, h, inject, onMounted, onBeforeUnmount, nextTick, toRef } from 'vue'
import { useAppConfig } from '#imports'
import { useComponentProps, useComponentTheme } from '../composables/useComponentProps'
import { useEditorMenu } from '../composables/useEditorMenu'
import { useLocale } from '../composables/useLocale'
import { createHandlers } from '../utils/editor'
import { tv } from '../utils/tv'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<EditorSuggestionMenuProps<T>>(), {
  pluginKey: 'suggestionMenu',
  char: '/'
})

const appearance = useComponentProps('editorSuggestionMenu', props, theme)
const componentTheme = useComponentTheme(() => theme)
const appConfig = useAppConfig() as EditorSuggestionMenu['AppConfig']
const { t } = useLocale()

const handlers = inject('editorHandlers', computed(() => createHandlers()))

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.editorSuggestionMenu)({
  size: appearance.size
}))

let menu: ReturnType<typeof useEditorMenu> | null = null
let unregister: (() => void) | undefined
let disposed = false

onMounted(async () => {
  await nextTick()

  const { editor, pluginKey } = props
  if (disposed || !editor || editor.isDestroyed) {
    return
  }

  menu = useEditorMenu({
    editor,
    char: props.char,
    pluginKey,
    items: toRef(() => props.items),
    filterFields: props.filterFields,
    limit: props.limit,
    options: props.options,
    suggestion: props.suggestion,
    appendTo: props.appendTo,
    label: toRef(() => t('editorSuggestionMenu.label')),
    b24ui,
    onSelect: (editor, range, item) => {
      // Skip if it's a label (non-interactive)
      if (item.type === 'label' || item.type === 'separator') return

      // Delete the trigger character and query text
      editor.chain().focus().deleteRange(range).run()

      // Execute the actual command using handlers
      const handler = handlers?.value?.[item.kind]
      if (handler) {
        handler.execute(editor, item).run()
      }
    },
    renderItem: (item, styles) => {
      // Render label (just text)
      if (item.type === 'label') {
        return [h('span', {}, item.label)]
      }

      // Render regular item
      const icon = safeIcon(item.icon)

      return [
        icon
          ? h(icon, { class: styles.value.itemLeadingIcon() })
          : null,
        h('span', { class: styles.value.itemWrapper() }, [
          h('span', { class: styles.value.itemLabel() }, item.label),
          item.description
            ? h('span', { class: styles.value.itemDescription() }, item.description)
            : null
        ])
      ]
    }
  })

  editor.registerPlugin(menu.plugin)
  unregister = () => {
    if (!editor.isDestroyed) editor.unregisterPlugin(pluginKey)
  }
})

onBeforeUnmount(() => {
  disposed = true
  if (menu) {
    menu.destroy()
    menu = null
  }

  unregister?.()
})
</script>

<template>
  <div />
</template>
