<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { IconProp } from '../../types/icons'
import type { LinkProps } from '../Link.vue'
import type { ComponentConfig } from '../../types/tv'
import theme from '#build/b24ui/prose/card'

type ProseCard = ComponentConfig<typeof theme, AppConfig, 'card', 'b24ui.prose'>

export interface ProseCardProps {
  to?: LinkProps['to']
  target?: LinkProps['target']
  icon?: IconProp
  iconName?: string
  title?: string
  description?: string
  /**
   * @defaultValue 'air-primary'
   */
  color?: ProseCard['variants']['color']
  class?: any
  b24ui?: ProseCard['slots']
}

export interface ProseCardSlots {
  default(props?: {}): VNode[]
  title(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../../composables/useComponentProps'
import { tv } from '../../utils/tv'
import { omitObjectAttrs, isUnsafeProseLink, omitUnsafeProseLinkAttrs } from '../../utils'
import { useThemeIcons } from '../../composables/useThemeIcons'
import B24Link from '../Link.vue'

const icons = useThemeIcons()

defineOptions({ inheritAttrs: false })

const _props = defineProps<ProseCardProps>()
const slots = defineSlots<ProseCardSlots>()

const props = useComponentProps('prose.card', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as ProseCard['AppConfig']

const linkTo = computed(() => isUnsafeProseLink(props.to) ? undefined : props.to)

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.prose?.card)({
  color: props.color,
  to: !!linkTo.value,
  title: !!props.title
}))

// eslint-disable-next-line vue/no-dupe-keys
const target = computed(() => props.target || (typeof linkTo.value === 'string' && linkTo.value.startsWith('http') ? '_blank' : undefined))

const ariaLabel = computed(() => (props.title || 'Card link').trim())

const iconFromIconName = computed(() => {
  if (!props.iconName) {
    return undefined
  }

  switch (props.iconName) {
    case 'InfoCircleIcon': return icons.InfoCircleIcon
    case 'GitHubIcon': return icons.GitHubIcon
    case 'MdnWebDocIcon': return icons.MdnWebDocIcon
    case 'Bitrix24Icon': return icons.Bitrix24Icon
    case 'DemonstrationOnIcon': return icons.DemonstrationOnIcon
  }

  return undefined
})
</script>

<template>
  <div v-bind="!linkTo ? omitObjectAttrs($attrs) : {}" data-slot="base" :class="b24ui.base({ class: [props.b24ui?.base, props.class] })">
    <B24Link
      v-if="linkTo"
      :aria-label="ariaLabel"
      v-bind="{ to: linkTo, target, ...omitUnsafeProseLinkAttrs($attrs) }"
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

    <p v-if="props.title || !!slots.title" data-slot="title" :class="b24ui.title({ class: props.b24ui?.title })">
      <slot name="title" mdc-unwrap="p">
        {{ props.title }}
      </slot>
    </p>

    <div v-if="!!slots.default" data-slot="description" :class="b24ui.description({ class: props.b24ui?.description })">
      <slot>
        {{ props.description }}
      </slot>
    </div>
  </div>
</template>
