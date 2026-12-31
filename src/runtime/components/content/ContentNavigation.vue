<script lang="ts">
import type { AccordionRootProps, AccordionRootEmits } from 'reka-ui'
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { ContentNavigationItem } from '@nuxt/content'
import theme from '#build/b24ui/content/content-navigation'
import type { BadgeProps } from '../Badge.vue'
import type { LinkProps } from '../Link.vue'
import type { IconProp } from '../../types/icons'
import type { ComponentConfig } from '../../types/tv'

type ContentNavigation = ComponentConfig<typeof theme, AppConfig, 'contentNavigation'>

export interface ContentNavigationLink extends ContentNavigationItem {
  /**
   * @IconComponent
   */
  icon?: IconProp
  /**
   * Display a badge on the link.
   * `{ color: 'air-tertiary', size: 'sm' }`{lang="ts-type"}
   */
  badge?: string | number | BadgeProps
  target?: LinkProps['target']
  /**
   * @IconComponent
   */
  trailingIcon?: IconProp
  disabled?: boolean
  children?: ContentNavigationLink[]
  defaultOpen?: boolean
  active?: boolean
  class?: any
  b24ui?: Partial<Pick<ContentNavigation['slots'], 'link' | 'linkLeadingIcon' | 'linkTitle' | 'linkTrailing' | 'linkTrailingIcon' | 'linkTrailingBadge' | 'linkTrailingBadgeSize' | 'linkTrailingIcon' | 'linkTitleExternalIcon' | 'trigger' | 'content' | 'item' | 'itemWithChildren'>>
}

export interface ContentNavigationProps<T extends ContentNavigationLink = ContentNavigationLink> extends Pick<AccordionRootProps, 'disabled' | 'type' | 'unmountOnHide'> {
  /**
   * The element or component this component should render as.
   * @defaultValue 'nav'
   */
  as?: any
  /**
   * When `true`, the tree will be opened based on the current route.
   * When `false`, the tree will be closed.
   * When `undefined` (default), the first item will be opened with `type="single"` and the first level will be opened with `type="multiple"`.
   */
  defaultOpen?: boolean
  /**
   * The icon displayed to toggle the accordion.
   * @defaultValue icons.chevronDown
   * @IconComponent
   */
  trailingIcon?: IconProp
  /**
   * @defaultValue 'air-primary'
   */
  color?: ContentNavigation['variants']['color']
  /**
   * @defaultValue 'pill'
   */
  variant?: ContentNavigation['variants']['variant']
  /**
   * Display a line next to the active link.
   * @defaultValue false
   */
  highlight?: boolean
  /**
   * @defaultValue 'air-primary'
   */
  highlightColor?: ContentNavigation['variants']['highlightColor']
  /**
   * When type is "single", prevents closing the open item when clicking its trigger.
   * When type is "multiple", disables the collapsible behavior.
   * @defaultValue true
   */
  collapsible?: boolean
  level?: number
  navigation?: T[]
  class?: any
  b24ui?: ContentNavigation['slots']
}

export interface ContentNavigationEmits extends AccordionRootEmits {}

type SlotProps<T> = (props: { link: T, active: boolean, b24ui: ContentNavigation['b24ui'] }) => VNode[]

export interface ContentNavigationSlots<T extends ContentNavigationLink = ContentNavigationLink> {
  'link'?: SlotProps<T>
  'link-leading'?: SlotProps<T>
  'link-title'?: SlotProps<T>
  'link-trailing'?: SlotProps<T>
}
</script>

<script setup lang="ts" generic="T extends ContentNavigationLink">
import { computed } from 'vue'
import { Primitive, AccordionRoot, AccordionItem, AccordionTrigger, AccordionContent } from 'reka-ui'
import { createReusableTemplate } from '@vueuse/core'
import { useRoute } from '#imports'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../../composables/useComponentProps'
import { useForwardProps } from '../../composables/useForwardProps'
import { pickLinkProps } from '../../utils/link'
import { safeIcon } from '../../utils'
import { tv } from '../../utils/tv'
import { mapContentNavigationItem } from '../../utils/content'
import { useThemeIcons } from '../../composables/useThemeIcons'
import B24ContentNavigation from './ContentNavigation.vue'
import B24Link from '../Link.vue'
import B24LinkBase from '../LinkBase.vue'
import B24Badge from '../Badge.vue'

const icons = useThemeIcons()

defineOptions({ inheritAttrs: false })

const _props = withDefaults(defineProps<ContentNavigationProps<T>>(), {
  as: 'nav',
  defaultOpen: undefined,
  level: 0,
  type: 'multiple',
  collapsible: true,
  highlight: false,
  unmountOnHide: true
})
const emits = defineEmits<ContentNavigationEmits>()
const slots = defineSlots<ContentNavigationSlots<T>>()

const props = useComponentProps<ContentNavigationProps<T>>('contentNavigation', _props, theme)

const rootProps = useForwardProps(props, ['collapsible', 'type', 'unmountOnHide'], emits)

const route = useRoute()
const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as ContentNavigation['AppConfig']

const [DefineLinkTemplate, ReuseLinkTemplate] = createReusableTemplate<{ link: ContentNavigationLink, active: boolean }>()

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.contentNavigation)({
  color: props.color,
  variant: props.variant,
  highlight: props.highlight,
  highlightColor: props.highlightColor || props.color
}))

const disabled = computed(() => props.disabled || (props.type === 'multiple' && props.collapsible === false))

function isRouteInTree(link: ContentNavigationLink, routePath: string): boolean {
  if (link.children?.length) {
    return link.children.some(child => isRouteInTree(child, routePath))
  }
  return routePath === link.path
}

const defaultValue = computed(() => {
  // When `defaultOpen` is `false`, return `undefined` to close all items
  if (props.defaultOpen === false) {
    return undefined
  }
  // When `defaultOpen` is `undefined`, open the first item or the first level
  if (props.defaultOpen === undefined) {
    return props.type === 'single' ? '0' : props.navigation?.map((link, index) => link.defaultOpen !== false && String(index)).filter(Boolean) as string[]
  }
  // When `defaultOpen` is `true`, open items based on the current route
  const indices = props.navigation?.reduce((acc, link, index) => {
    if (isRouteInTree(link, route.path)) {
      acc.push(String(index))
    }
    return acc
  }, [] as string[]) || []

  return props.type === 'multiple' ? indices : indices[0]
})
</script>

<template>
  <DefineLinkTemplate v-slot="{ link, active }">
    <slot name="link" :link="(link as T)" :active="active" :b24ui="b24ui">
      <slot name="link-leading" :link="(link as T)" :active="active" :b24ui="b24ui">
        <Component :is="safeIcon(link.icon)" v-if="safeIcon(link.icon)" data-slot="linkLeadingIcon" :class="b24ui.linkLeadingIcon({ class: [props.b24ui?.linkLeadingIcon, link.b24ui?.linkLeadingIcon], active })" />
      </slot>

      <span v-if="link.title || !!slots['link-title']" data-slot="linkTitle" :class="b24ui.linkTitle({ class: [props.b24ui?.linkTitle, link.b24ui?.linkTitle], active })">
        <slot name="link-title" :link="(link as T)" :active="active" :b24ui="b24ui">
          {{ link.title }}
        </slot>

        <Component :is="icons.external" v-if="link.target === '_blank'" data-slot="linkTitleExternalIcon" :class="b24ui.linkTitleExternalIcon({ class: [props.b24ui?.linkTitleExternalIcon, link.b24ui?.linkTitleExternalIcon], active })" />
      </span>

      <span v-if="(link.badge || link.badge === 0) || (link.children?.length && !disabled) || safeIcon(link.trailingIcon) || !!slots['link-trailing']" data-slot="linkTrailing" :class="b24ui.linkTrailing({ class: [props.b24ui?.linkTrailing, link.b24ui?.linkTrailing] })">
        <slot name="link-trailing" :link="(link as T)" :active="active" :b24ui="b24ui">
          <B24Badge
            v-if="link.badge || link.badge === 0"
            color="air-tertiary"
            :size="((props.b24ui?.linkTrailingBadgeSize || b24ui.linkTrailingBadgeSize()) as BadgeProps['size'])"
            v-bind="(typeof link.badge === 'string' || typeof link.badge === 'number') ? { label: link.badge } : link.badge"
            data-slot="linkTrailingBadge"
            :class="b24ui.linkTrailingBadge({ class: props.b24ui?.linkTrailingBadge })"
          />
          <Component :is="safeIcon(link.trailingIcon) || props.trailingIcon || icons.chevronDown" v-if="link.children?.length && !disabled" data-slot="linkTrailingIcon" :class="b24ui.linkTrailingIcon({ class: [props.b24ui?.linkTrailingIcon, link.b24ui?.linkTrailingIcon] })" />
          <Component :is="safeIcon(link.trailingIcon)" v-else-if="safeIcon(link.trailingIcon)" data-slot="linkTrailingIcon" :class="b24ui.linkTrailingIcon({ class: [props.b24ui?.linkTrailingIcon, link.b24ui?.linkTrailingIcon] })" />
        </slot>
      </span>
    </slot>
  </DefineLinkTemplate>

  <Primitive :as="props.as" data-slot="root" v-bind="$attrs" :as-child="props.level! > 0" :class="b24ui.root({ class: [props.b24ui?.root, props.class] })">
    <AccordionRoot
      as="ul"
      :disabled="disabled"
      v-bind="rootProps"
      :model-value="disabled ? defaultValue : undefined"
      :default-value="disabled ? undefined : defaultValue"
      :class="props.level! > 0 ? b24ui.listWithChildren({ class: props.b24ui?.listWithChildren }) : b24ui.list({ class: props.b24ui?.list })"
    >
      <template v-for="(link, index) in props.navigation" :key="`${index}-${link.path}`">
        <AccordionItem
          v-if="link.children?.length"
          as="li"
          :disabled="!!link.disabled"
          data-slot="itemWithChildren"
          :class="b24ui.itemWithChildren({ class: [props.b24ui?.itemWithChildren, link.b24ui?.itemWithChildren], level: props.level! > 0 })"
          :value="String(index)"
        >
          <AccordionTrigger
            as="button"
            :class="[
              b24ui.link({ class: [props.b24ui?.link, link.b24ui?.link, link.class], active: link.active, disabled: !!link.disabled || disabled }),
              b24ui.trigger({ class: [props.b24ui?.trigger, link.b24ui?.trigger], disabled: !!link.disabled || disabled })
            ]"
          >
            <ReuseLinkTemplate :link="link" :active="link.active || false" />
          </AccordionTrigger>

          <AccordionContent data-slot="content" :class="b24ui.content({ class: [props.b24ui?.content, link.b24ui?.content] })">
            <B24ContentNavigation
              v-bind="rootProps"
              :navigation="link.children"
              :default-open="props.defaultOpen"
              :level="props.level! + 1"
              :trailing-icon="props.trailingIcon"
              :color="props.color"
              :variant="props.variant"
              :highlight="props.highlight"
              :highlight-color="props.highlightColor"
              :b24ui="props.b24ui"
            >
              <template v-for="(_, name) in slots" #[name]="slotData">
                <slot :name="name" v-bind="{ ...slotData, link: slotData.link as T }" />
              </template>
            </B24ContentNavigation>
          </AccordionContent>
        </AccordionItem>

        <li v-else data-slot="item" :class="b24ui.item({ class: [props.b24ui?.item, link.b24ui?.item], level: props.level! > 0 })">
          <B24Link v-slot="{ active, ...slotProps }" v-bind="pickLinkProps(mapContentNavigationItem(link) as LinkProps)" custom>
            <B24LinkBase v-bind="slotProps" data-slot="link" :class="b24ui.link({ class: [props.b24ui?.link, link.b24ui?.link, link.class], active, disabled: !!link.disabled, level: props.level! > 0 })">
              <ReuseLinkTemplate :link="link" :active="active" />
            </B24LinkBase>
          </B24Link>
        </li>
      </template>
    </AccordionRoot>
  </Primitive>
</template>
