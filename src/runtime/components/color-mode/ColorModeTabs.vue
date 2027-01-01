<script lang="ts">
import type { TabsProps } from '../Tabs.vue'

export interface ColorModeTabsProps extends Omit<TabsProps, 'items' | 'modelValue' | 'defaultValue' | 'content' | 'valueKey' | 'labelKey' | 'unmountOnHide'> {}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { useMounted } from '@vueuse/core'
import { useColorMode } from '#imports'
import { useForwardProps } from '../../composables/useForwardProps'
import { useLocale } from '../../composables/useLocale'
import { usePrefix } from '../../composables/usePrefix'
import { useThemeIcons } from '../../composables/useThemeIcons'
import { omit } from '../../utils'
import B24Tabs from '../Tabs.vue'

defineOptions({ inheritAttrs: false })

const props = defineProps<ColorModeTabsProps>()
const tabsProps = useForwardProps(props)
const icons = useThemeIcons()
const { t } = useLocale()
const prefix = usePrefix()
const colorMode = useColorMode()
const mounted = useMounted()

const items = computed(() => [
  { value: 'system', label: t('colorMode.system'), icon: icons.system },
  { value: 'light', label: t('colorMode.light'), icon: icons.light },
  { value: 'dark', label: t('colorMode.dark'), icon: icons.dark }
])

const tabsUi = computed(() => {
  const label = props.b24ui?.label
  return { ...props.b24ui, label: typeof label === 'function' ? label : [prefix('sr-only'), label] }
})

// Keep the SSR selection through hydration. Both Air Edge variants are light modes.
const preference = computed({
  get() {
    if (!mounted.value) return 'system'
    const mode = colorMode.preference
    if (mode === 'edge-dark' || mode === 'edge-light') return 'light'
    return mode === 'dark' || mode === 'light' ? mode : 'system'
  },
  set(value: string | number) {
    if (value === 'system' || value === 'light' || value === 'dark') colorMode.preference = value
  }
})
</script>

<template>
  <B24Tabs
    v-if="!colorMode.forced"
    v-bind="{ ...tabsProps, ...omit($attrs, ['value-key', 'valueKey', 'label-key', 'labelKey', 'model-value', 'modelValue']) }"
    v-model="preference"
    :items="items"
    value-key="value"
    label-key="label"
    :b24ui="tabsUi"
    :content="false"
  />
</template>
