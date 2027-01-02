<script lang="ts">
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/prose/code-icon'
import type { IconProp } from '../../types/icons'
import type { ComponentConfig } from '../../types/tv'

type ProseCodeIcon = ComponentConfig<typeof theme, AppConfig, 'codeIcon', 'b24ui.prose'>

export interface ProseCodeIconProps {
  icon?: IconProp
  iconName?: string
  filename?: string
}
</script>

<script setup lang="ts">
import { useThemeConfig } from '../../composables/useComponentProps'
import { omitObjectAttrs, safeIcon } from '../../utils'
import { computed } from 'vue'
import { defu } from 'defu'
import { fileTypeIcons } from '../../dictionary/file-type-icons'
import B24Icon from '../Icon.vue'
// Named `dictionary` rather than `icons`: the local `icons` below is the
// filename-to-name map from `app.config`, and shadowing it here would be a
// silent swap of two different things.
import { useThemeIcons } from '../../composables/useThemeIcons'

defineOptions({ inheritAttrs: false })

const dictionary = useThemeIcons()

const props = defineProps<ProseCodeIconProps>()

const appConfig = useThemeConfig() as ProseCodeIcon['AppConfig']

const icons = computed<any>(() => defu(appConfig.b24ui?.prose?.codeIcon || {}, theme))

const icon = computed(() => {
  if (safeIcon(props.icon)) {
    return props.icon
  }

  if (props.iconName) {
    return iconFromIconName(props.iconName)
  }

  if (!props.filename) {
    return
  }

  const cleanFilename = props.filename.replace(/\s*\(.*\)\s*$/, '')

  const extension = cleanFilename.includes('.') && cleanFilename.split('.').pop()
  const name = cleanFilename.split('/').pop()
  const iconName = (name && icons.value[name.toLowerCase()]) ?? (extension && (icons.value[extension] ?? `TerminalIcon`))

  return iconFromIconName(iconName)
})

const iconFromIconName = (iconName: unknown) => {
  if (typeof iconName !== 'string' || !iconName) {
    return undefined
  }

  if (iconName === 'NuxtIcon') return dictionary.NuxtIcon
  if (Object.hasOwn(fileTypeIcons, iconName)) return fileTypeIcons[iconName]
}
</script>

<template>
  <B24Icon v-if="icon" v-bind="omitObjectAttrs($attrs)" :name="icon" :mode="icon === props.icon ? undefined : 'svg'" />
</template>
