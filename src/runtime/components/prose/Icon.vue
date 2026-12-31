<script lang="ts">
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/prose/icon'
import type { ComponentConfig } from '../../types/tv'

type ProseIcon = ComponentConfig<typeof theme, AppConfig, 'icon', 'b24ui.prose'>

export interface ProseIconProps {
  /**
   * An Iconify name of the Bitrix24 collection: `i-bx24-outline-check-l` or `bx24:outline-check-l`.
   * Anything else renders nothing (`B24Icon`).
   */
  name: string
  class?: any
  b24ui?: { base?: any }
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { useAppConfig } from '#imports'
import { useComponentProps, useComponentTheme } from '../../composables/useComponentProps'
import { tv } from '../../utils/tv'
import B24Icon from '../Icon.vue'

const _props = defineProps<ProseIconProps>()

const props = useComponentProps('prose.icon', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useAppConfig() as ProseIcon['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.prose?.icon))
</script>

<template>
  <B24Icon :name="props.name" :class="b24ui().base({ class: [props.b24ui?.base, props.class] })" />
</template>
