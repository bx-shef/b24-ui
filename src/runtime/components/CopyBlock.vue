<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/copy-block'
import type { ComponentConfig } from '../types/tv'
import type { CopyButtonError } from './CopyButton.vue'

type CopyBlock = ComponentConfig<typeof theme, AppConfig, 'copyBlock'>

export interface CopyBlockProps {
  /** Original, unformatted code or text. */
  text: string
  filename?: string
  /** Hold copying until the application finishes the block. */
  streaming?: boolean
  label?: string
  class?: any
  b24ui?: CopyBlock['slots']
}
export interface CopyBlockEmits {
  copied: []
  error: [reason: CopyButtonError]
}
export interface CopyBlockSlots {
  default?(props: { text: string }): VNode[]
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { useAppConfig } from '#imports'
import { useComponentProps, useComponentTheme } from '../composables/useComponentProps'
import { tv } from '../utils/tv'
import B24CopyButton from './CopyButton.vue'

const _props = defineProps<CopyBlockProps>()
const props = useComponentProps('copyBlock', _props, theme)
const emit = defineEmits<CopyBlockEmits>()
defineSlots<CopyBlockSlots>()
const componentTheme = useComponentTheme(() => theme)
const appConfig = useAppConfig() as CopyBlock['AppConfig']
// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.copyBlock)())
</script>

<template>
  <figure data-slot="root" :class="b24ui.root({ class: [props.b24ui?.root, props.class] })">
    <figcaption data-slot="header" :class="b24ui.header({ class: props.b24ui?.header })">
      <span v-if="props.filename" data-slot="filename" :class="b24ui.filename({ class: props.b24ui?.filename })">{{ props.filename }}</span>
      <B24CopyButton
        data-slot="copy"
        :text="props.text"
        :label="props.label"
        :disabled="props.streaming"
        :class="b24ui.copy({ class: props.b24ui?.copy })"
        @copied="emit('copied')"
        @error="emit('error', $event)"
      />
    </figcaption>
    <div data-slot="body" :aria-busy="props.streaming" :class="b24ui.body({ class: props.b24ui?.body })">
      <slot :text="props.text">
        <pre data-slot="pre" :class="b24ui.pre({ class: props.b24ui?.pre })"><code data-slot="code" :class="b24ui.code({ class: props.b24ui?.code })">{{ props.text }}</code></pre>
      </slot>
    </div>
  </figure>
</template>
