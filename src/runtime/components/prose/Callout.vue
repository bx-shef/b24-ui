<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { IconProp } from '../../types/icons'
import type { LinkProps } from '../Link.vue'
import type { ComponentConfig } from '../../types/tv'
import theme from '#build/b24ui/prose/callout'

type ProseCallout = ComponentConfig<typeof theme, AppConfig, 'callout', 'b24ui.prose'>

export interface ProseCalloutProps {
  to?: LinkProps['to']
  target?: LinkProps['target']
  icon?: IconProp
  iconName?: string
  /**
   * @defaultValue 'air-primary'
   */
  color?: ProseCallout['variants']['color']
  class?: any
  b24ui?: ProseCallout['slots']
}

export interface ProseCalloutSlots {
  default(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed, useId } from 'vue'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../../composables/useComponentProps'
import { tv } from '../../utils/tv'
import { omitObjectAttrs, isUnsafeProseLink, omitUnsafeProseLinkAttrs, resolveIcon } from '../../utils'
import { useThemeIcons } from '../../composables/useThemeIcons'
import B24Link from '../Link.vue'

const icons = useThemeIcons()

defineOptions({ inheritAttrs: false })

const _props = defineProps<ProseCalloutProps>()

defineSlots<ProseCalloutSlots>()

const props = useComponentProps('prose.callout', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as ProseCallout['AppConfig']

const linkTo = computed(() => isUnsafeProseLink(props.to) ? undefined : props.to)

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.prose?.callout)({
  color: props.color,
  to: !!linkTo.value
}))

// eslint-disable-next-line vue/no-dupe-keys
const target = computed(() => props.target || (typeof linkTo.value === 'string' && linkTo.value.startsWith('http') ? '_blank' : undefined))

const baseId = useId()

function linkAttrs(attrs: Record<string, unknown>) {
  const safe = omitUnsafeProseLinkAttrs(attrs)
  const label = safe['aria-label']
  if (!(typeof label === 'string' && label.trim()) && !safe['aria-labelledby']) {
    safe['aria-labelledby'] = baseId
  }
  return safe
}

const iconFromIconName = computed(() => resolveIcon(props.iconName, icons))
</script>

<template>
  <div v-bind="!linkTo ? omitObjectAttrs($attrs) : {}" :id="linkTo ? baseId : undefined" data-slot="base" :class="b24ui.base({ class: props.class })">
    <B24Link
      v-if="linkTo"
      v-bind="{ to: linkTo, target, ...linkAttrs($attrs) }"
      class="focus:outline-none"
      raw
    >
      <span class="absolute inset-0" aria-hidden="true" />
    </B24Link>

    <Component
      :is="props.icon"
      v-if="props.icon"
      data-slot="icon"
      :class="b24ui.icon({ class: props.b24ui?.icon })"
    />
    <Component
      :is="iconFromIconName"
      v-else-if="props.iconName"
      data-slot="icon"
      :class="b24ui.icon({ class: props.b24ui?.icon })"
    />
    <Component
      :is="icons.external"
      v-if="!!linkTo && target === '_blank'"
      data-slot="externalIcon"
      :class="b24ui.externalIcon({ class: props.b24ui?.externalIcon })"
    />
    <slot mdc-unwrap="p" />
  </div>
</template>
