<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/prose/pre'
import type { IconProp } from '../../types/icons'
import type { ComponentConfig } from '../../types/tv'
import type { ButtonProps } from '../Button.vue'

type ProsePre = ComponentConfig<typeof theme, AppConfig, 'pre', 'b24ui.prose'>
const copyKeys = [
  'label', 'color', 'activeColor', 'depth', 'activeDepth', 'size', 'rounded', 'block',
  'icon', 'loading', 'loadingAuto', 'disabled', 'active', 'normalCase', 'useWait', 'useClock',
  'useDropdown', 'class', 'b24ui'
] as const satisfies readonly (keyof ButtonProps)[]

type CopyProps = Pick<ButtonProps, typeof copyKeys[number]>

export interface ProsePreProps {
  icon?: IconProp
  code?: string
  language?: string
  filename?: string
  highlights?: number[]
  hideHeader?: boolean
  meta?: string
  /**
   * Display a button to copy the code to the clipboard.
   * `{ size: 'sm', color: 'air-secondary-no-accent' }`{lang="ts-type"}
   * @defaultValue true
   */
  copy?: boolean | CopyProps
  class?: any
  style?: any
  b24ui?: ProsePre['slots']
}

export interface ProsePreSlots {
  default(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { VisuallyHidden } from 'reka-ui'
import { useClipboard } from '@vueuse/core'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../../composables/useComponentProps'
import { useLocale } from '../../composables/useLocale'
import { tv } from '../../utils/tv'
import { omitObjectAttrs, omit } from '../../utils'
import { useThemeIcons } from '../../composables/useThemeIcons'
import B24CodeIcon from './CodeIcon.vue'
import B24Button from '../Button.vue'

const icons = useThemeIcons()

defineOptions({ inheritAttrs: false })

const _props = withDefaults(defineProps<ProsePreProps>(), {
  copy: true
})

defineSlots<ProsePreSlots>()

const props = useComponentProps('prose.pre', _props, theme)

const { t } = useLocale()
const { copy: copyToClipboard, copied } = useClipboard()
const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as ProsePre['AppConfig']

const baseRef = useTemplateRef('baseRef')

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.prose?.pre)())

// Markdown can configure the copy button's appearance and state.
const copyProps = computed(() => {
  const copy = props.copy
  if (!copy || typeof copy !== 'object' || Array.isArray(copy)) return {}
  return Object.fromEntries(copyKeys.filter(key => Object.hasOwn(copy, key)).map(key => [key, copy[key]]))
})

function codeTabindex({ role, tabindex }: Record<string, unknown>) {
  if (role !== 'tabpanel' && (typeof tabindex === 'string' || typeof tabindex === 'number')) return tabindex
}

// Spoken by the live region below. It is emptied first so that a second copy
// within `copiedDuring` is announced again: the text would not change otherwise.
const announcement = ref('')
watch(copied, (value) => {
  if (!value) announcement.value = ''
})

async function copyCode() {
  const code = props.code ?? baseRef.value?.textContent ?? ''

  announcement.value = ''
  await copyToClipboard(code)
  await nextTick()
  announcement.value = t('prose.pre.copied')
}
</script>

<template>
  <div data-slot="root" :class="b24ui.root({ class: [props.b24ui?.root], filename: !!props.filename })" v-bind="omitObjectAttrs($attrs.role === 'tabpanel' ? $attrs : omit($attrs, ['tabindex']))">
    <div v-if="props.filename && !props.hideHeader" data-slot="header" :class="b24ui.header({ class: props.b24ui?.header })">
      <B24CodeIcon :icon="props.icon" :filename="props.filename" data-slot="icon" :class="b24ui.icon({ class: props.b24ui?.icon })" />

      <span data-slot="filename" :class="b24ui.filename({ class: props.b24ui?.filename })">{{ props.filename }}</span>
    </div>

    <B24Button
      v-if="props.copy"
      color="air-secondary-no-accent"
      size="sm"
      :aria-label="t('prose.pre.copy')"
      data-slot="copy"
      :class="b24ui.copy({ class: props.b24ui?.copy })"
      :icon="copied ? icons.copyCheck : icons.copy"
      :b24ui="{ leadingIcon: [copied ? 'text-(--ui-color-accent-main-success)' : 'text-(--ui-btn-color)'] }"
      v-bind="copyProps"
      @click="copyCode"
    />

    <VisuallyHidden v-if="props.copy" aria-live="polite">
      {{ announcement }}
    </VisuallyHidden>

    <pre ref="baseRef" data-slot="base" :class="b24ui.base({ class: [props.b24ui?.base, props.class] })" :tabindex="codeTabindex($attrs)"><slot /></pre>
  </div>
</template>
