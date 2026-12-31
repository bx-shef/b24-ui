<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/changelog-version'
import type { BadgeProps } from './Badge.vue'
import type { LinkProps } from './Link.vue'
import type { UserProps } from './User.vue'
import type { ImgHTMLAttributes } from '../types/html'
import type { ComponentConfig } from '../types/tv'

type ChangelogVersion = ComponentConfig<typeof theme, AppConfig, 'changelogVersion'>

export interface ChangelogVersionProps {
  /**
   * The element or component this component should render as.
   * @defaultValue 'article'
   */
  as?: any | { root?: any, title?: any }
  title?: string
  description?: string
  /** The date of the changelog version. Can be a string or a Date object. */
  date?: string | Date
  /**
   * Display a badge on the changelog version.
   * Can be a string or an object.
   * `{ color: 'air-secondary' }`{lang="ts-type"}
   */
  badge?: string | BadgeProps
  /** The authors of the changelog version. */
  authors?: UserProps[]
  /** The image of the changelog version. Can be a string or an object. */
  image?: string | (Partial<ImgHTMLAttributes> & { [key: string]: any })
  /**
   * Display an indicator dot on the left.
   * @defaultValue true
   */
  indicator?: boolean
  to?: LinkProps['to']
  target?: LinkProps['target']
  onClick?: (event: MouseEvent) => void
  class?: any
  b24ui?: ChangelogVersion['slots']
}

export interface ChangelogVersionSlots {
  header?(props?: {}): VNode[]
  badge?(props: { b24ui: ChangelogVersion['b24ui'] }): VNode[]
  date?(props?: {}): VNode[]
  title?(props?: {}): VNode[]
  description?(props?: {}): VNode[]
  image?(props: { b24ui: ChangelogVersion['b24ui'] }): VNode[]
  body?(props?: {}): VNode[]
  footer?(props?: {}): VNode[]
  authors?(props?: {}): VNode[]
  actions?(props?: {}): VNode[]
  indicator?(props: { b24ui: ChangelogVersion['b24ui'] }): VNode[]
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { Primitive, useDateFormatter } from 'reka-ui'
import { createReusableTemplate } from '@vueuse/core'
import { useAppConfig } from '#imports'
import { useLocale } from '../composables/useLocale'
import { useComponentProps, useComponentTheme } from '../composables/useComponentProps'
import { usePrefix } from '../composables/usePrefix'
import ImageComponent from '#build/b24ui-image-component'
import { getSlotChildrenText, resolveAs } from '../utils'
import { tv } from '../utils/tv'
import B24Link from './Link.vue'
import B24Badge from './Badge.vue'
import B24User from './User.vue'

defineOptions({ inheritAttrs: false })

const _props = withDefaults(defineProps<ChangelogVersionProps>(), {
  indicator: true
})
const slots = defineSlots<ChangelogVersionSlots>()

const props = useComponentProps('changelogVersion', _props, theme)

const { locale } = useLocale()
const componentTheme = useComponentTheme(() => theme)
const appConfig = useAppConfig() as ChangelogVersion['AppConfig']
// The locale `code` here is Bitrix24's (`br`, `la`, `sc` …), not a BCP 47 tag;
// `Intl` needs the locale's `locale` (`pt-BR`, `es`, `zh-CN` …).
const formatter = useDateFormatter(locale.value.locale || locale.value.code)
const prefix = usePrefix()

const [DefineLinkTemplate, ReuseLinkTemplate] = createReusableTemplate()
const [DefineDateTemplate, ReuseDateTemplate] = createReusableTemplate<{ hidden?: boolean }>({
  props: {
    hidden: {
      type: Boolean,
      default: false
    }
  }
})

// eslint-disable-next-line vue/no-dupe-keys
const as = computed(() => resolveAs(props.as, { root: 'article', title: 'h2' }))

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.changelogVersion)({
  to: !!props.to || !!props.onClick
}))

// eslint-disable-next-line vue/no-dupe-keys
const date = computed(() => {
  if (!props.date) {
    return
  }

  try {
    return formatter.custom(new Date(props.date), { dateStyle: 'medium', timeZone: 'UTC' })
  } catch {
    return props.date
  }
})
const datetime = computed(() => {
  if (!props.date) {
    return
  }

  try {
    return new Date(props.date)?.toISOString()
  } catch {
    return undefined
  }
})
const ariaLabel = computed(() => {
  const slotText = slots.title && getSlotChildrenText(slots.title())
  return (slotText || props.title || 'Version link').trim()
})
</script>

<template>
  <DefineLinkTemplate>
    <B24Link
      v-if="props.to"
      :aria-label="ariaLabel"
      v-bind="{ 'to': props.to, 'target': props.target, ...$attrs, 'data-slot': undefined }"
      :class="prefix('focus:outline-none peer')"
      raw
    >
      <span :class="prefix('absolute inset-0')" aria-hidden="true" />
    </B24Link>
  </DefineLinkTemplate>

  <DefineDateTemplate v-slot="{ hidden }">
    <time v-if="date" :datetime="datetime" data-slot="date" :class="b24ui.date({ class: props.b24ui?.date, hidden })">
      <slot name="date">
        {{ date }}
      </slot>
    </time>
  </DefineDateTemplate>

  <Primitive :as="as.root" v-bind="!props.to ? $attrs : {}" :data-slot="($attrs['data-slot'] as string | undefined) ?? 'root'" :class="b24ui.root({ class: [props.b24ui?.root, props.class] })" @click="props.onClick">
    <div v-if="!!props.indicator || !!slots.indicator" data-slot="indicator" :class="b24ui.indicator({ class: props.b24ui?.indicator })">
      <slot name="indicator" :b24ui="b24ui">
        <ReuseDateTemplate />

        <div data-slot="dot" :class="b24ui.dot({ class: props.b24ui?.dot })">
          <div data-slot="dotInner" :class="b24ui.dotInner({ class: props.b24ui?.dotInner })" />
        </div>
      </slot>
    </div>

    <div data-slot="container" :class="b24ui.container({ class: props.b24ui?.container })">
      <div v-if="!!slots.header || (date || !!slots.date) || (props.badge || !!slots.badge) || (props.title || !!slots.title) || (props.description || !!slots.description) || (props.image || !!slots.image)" data-slot="header" :class="b24ui.header({ class: props.b24ui?.header })">
        <slot name="header">
          <div v-if="(date || !!slots.date) || (props.badge || !!slots.badge)" data-slot="meta" :class="b24ui.meta({ class: props.b24ui?.meta, badge: (!!props.badge || !!slots.badge) || !props.indicator })">
            <slot name="badge" :b24ui="b24ui">
              <B24Badge
                v-if="props.badge"
                color="air-secondary"
                v-bind="typeof props.badge === 'string' ? { label: props.badge } : props.badge"
                data-slot="badge"
                :class="b24ui.badge({ class: props.b24ui?.badge })"
              />
            </slot>

            <ReuseDateTemplate :hidden="!!props.indicator" />
          </div>

          <Primitive v-if="props.title || !!slots.title" :as="as.title" data-slot="title" :class="b24ui.title({ class: props.b24ui?.title })">
            <ReuseLinkTemplate />

            <slot name="title">
              {{ props.title }}
            </slot>
          </Primitive>

          <div v-if="props.description || !!slots.description" data-slot="description" :class="b24ui.description({ class: props.b24ui?.description })">
            <slot name="description">
              {{ props.description }}
            </slot>
          </div>

          <div v-if="props.image || !!slots.image" data-slot="imageWrapper" :class="b24ui.imageWrapper({ class: props.b24ui?.imageWrapper })">
            <slot name="image" :b24ui="b24ui">
              <component
                :is="ImageComponent"
                v-if="props.image"
                v-bind="typeof props.image === 'string' ? { src: props.image, alt: props.title } : { alt: props.title, ...props.image }"
                data-slot="image"
                :class="b24ui.image({ class: props.b24ui?.image, to: !!props.to })"
              />
            </slot>

            <ReuseLinkTemplate />
          </div>
        </slot>
      </div>

      <slot name="body" />

      <div v-if="!!slots.footer || (props.authors?.length || !!slots.authors) || !!slots.actions" data-slot="footer" :class="b24ui.footer({ class: props.b24ui?.footer, body: !!slots.body })">
        <slot name="footer">
          <div v-if="props.authors?.length || !!slots.authors" data-slot="authors" :class="b24ui.authors({ class: props.b24ui?.authors })">
            <slot name="authors">
              <B24User
                v-for="(author, index) in props.authors"
                :key="index"
                v-bind="author"
              />
            </slot>
          </div>

          <slot name="actions" />
        </slot>
      </div>
    </div>
  </Primitive>
</template>
