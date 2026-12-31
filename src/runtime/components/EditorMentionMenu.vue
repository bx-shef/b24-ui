<script lang="ts">
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/editor-mention-menu'
import type { EditorMenuOptions } from '../composables/useEditorMenu'
import type { IconProp } from '../types/icons'
import type { AvatarProps } from './Avatar.vue'
import type { ComponentConfig } from '../types/tv'

type EditorMentionMenu = ComponentConfig<typeof theme, AppConfig, 'editorMentionMenu'>

export interface EditorMentionMenuItem {
  label: string
  description?: string
  /**
   * @IconComponent
   */
  icon?: IconProp
  avatar?: AvatarProps
  disabled?: boolean
  class?: any
  [key: string]: any
}

export interface EditorMentionMenuProps<T extends EditorMentionMenuItem = EditorMentionMenuItem> extends Partial<Pick<EditorMenuOptions<T>, 'editor' | 'char' | 'pluginKey' | 'filterFields' | 'limit' | 'options' | 'suggestion' | 'appendTo'>> {
  /**
   * @defaultValue 'md'
   */
  size?: EditorMentionMenu['variants']['size']
  items?: T[] | T[][]
  class?: any
  b24ui?: EditorMentionMenu['slots']
}
</script>

<script setup lang="ts" generic="T extends EditorMentionMenuItem">
import { safeIcon } from '../utils'
import { computed, h, onMounted, onBeforeUnmount, nextTick, toRef } from 'vue'
import { useAppConfig } from '#imports'
import { useComponentProps, useComponentTheme } from '../composables/useComponentProps'
import { useEditorMenu } from '../composables/useEditorMenu'
import { useLocale } from '../composables/useLocale'
import { tv } from '../utils/tv'
import B24Avatar from './Avatar.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<EditorMentionMenuProps<T>>(), {
  pluginKey: 'mentionMenu',
  char: '@'
})

const appearance = useComponentProps('editorMentionMenu', props, theme)
const componentTheme = useComponentTheme(() => theme)
const appConfig = useAppConfig() as EditorMentionMenu['AppConfig']
const { t } = useLocale()

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.editorMentionMenu)({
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
    label: toRef(() => t('editorMentionMenu.label')),
    b24ui,
    onSelect: (editor, range, item) => {
      // Delete the trigger character and query text, then insert the mention
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          type: 'mention',
          attrs: {
            ...item,
            mentionSuggestionChar: props.char
          }
        })
        .run()
    },
    renderItem: (item, styles) => {
      const icon = safeIcon(item.icon)

      return [
      /**
       * @memo Icon - first, Avatar - second
       */
        icon
          ? h(icon, { class: styles.value.itemLeadingIcon() })
          : item.avatar
            ? h(B24Avatar, { ...item.avatar, size: item.avatar.size ?? styles.value.itemLeadingAvatarSize(), class: styles.value.itemLeadingAvatar() })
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
