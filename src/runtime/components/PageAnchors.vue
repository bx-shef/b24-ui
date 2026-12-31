<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/page-anchors'
import type { IconProp } from '../types/icons'
import type { LinkProps } from './Link.vue'
import type { ComponentConfig } from '../types/tv'

type PageAnchors = ComponentConfig<typeof theme, AppConfig, 'pageAnchors'>

export interface PageAnchor extends Omit<LinkProps, 'b24ui' | 'custom'> {
  label: string
  /**
   * @IconComponent
   */
  icon?: IconProp
  class?: any
  b24ui?: Partial<Pick<PageAnchors['slots'], 'item' | 'link' | 'linkLabel' | 'linkLabelExternalIcon' | 'linkLeading' | 'linkLeadingIcon'>>
}

export interface PageAnchorsProps<T extends PageAnchor = PageAnchor> {
  /**
   * The element or component this component should render as.
   * @defaultValue 'nav'
   */
  as?: any
  links?: T[]
  class?: any
  b24ui?: PageAnchors['slots']
}

type SlotProps<T> = (props: { link: T, active: boolean, b24ui: PageAnchors['b24ui'] }) => VNode[]

export interface PageAnchorsSlots<T extends PageAnchor = PageAnchor> {
  'link'?: SlotProps<T>
  'link-leading'?: SlotProps<T>
  'link-label'?(props: { link: T, active: boolean }): VNode[]
  'link-trailing'?(props: { link: T, active: boolean }): VNode[]
}
</script>

<script setup lang="ts" generic="T extends PageAnchor">
import { computed } from 'vue'
import { Primitive } from 'reka-ui'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { safeIcon } from '../utils'
import { pickLinkProps } from '../utils/link'
import { tv } from '../utils/tv'
import { useThemeIcons } from '../composables/useThemeIcons'
import B24Link from './Link.vue'
import B24LinkBase from './LinkBase.vue'

const icons = useThemeIcons()

const _props = withDefaults(defineProps<PageAnchorsProps<T>>(), {
  as: 'nav'
})
const slots = defineSlots<PageAnchorsSlots<T>>()

const props = useComponentProps<PageAnchorsProps<T>>('pageAnchors', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as PageAnchors['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.pageAnchors)())
</script>

<template>
  <Primitive :as="props.as" data-slot="root" :class="b24ui.root({ class: [props.b24ui?.root, props.class] })">
    <ul data-slot="list" :class="b24ui.list({ class: props.b24ui?.list })">
      <li v-for="(link, index) in props.links" :key="index" data-slot="item" :class="b24ui.item({ class: [props.b24ui?.item, link.b24ui?.item] })">
        <B24Link v-slot="{ active, ...slotProps }" v-bind="pickLinkProps(link)" custom>
          <B24LinkBase v-bind="slotProps" data-slot="link" :class="b24ui.link({ class: [props.b24ui?.link, link.b24ui?.link, link.class], active })">
            <slot name="link" :link="link" :active="active" :b24ui="b24ui">
              <div v-if="safeIcon(link.icon) || !!slots['link-leading']" data-slot="linkLeading" :class="b24ui.linkLeading({ class: [props.b24ui?.linkLeading, link.b24ui?.linkLeading], active })">
                <slot name="link-leading" :link="link" :active="active" :b24ui="b24ui">
                  <Component
                    :is="safeIcon(link.icon)"
                    v-if="safeIcon(link.icon)"
                    data-slot="linkLeadingIcon"
                    :class="b24ui.linkLeadingIcon({ class: [props.b24ui?.linkLeadingIcon, link.b24ui?.linkLeadingIcon], active })"
                  />
                </slot>
              </div>

              <span v-if="link.label || !!slots['link-label']" data-slot="linkLabel" :class="b24ui.linkLabel({ class: [props.b24ui?.linkLabel, link.b24ui?.linkLabel], active })">
                <slot name="link-label" :link="link" :active="active">
                  {{ link.label }}
                </slot>

                <Component
                  :is="icons.external"
                  v-if="link.target === '_blank'"
                  data-slot="linkLabelExternalIcon"
                  :class="b24ui.linkLabelExternalIcon({ class: [props.b24ui?.linkLabelExternalIcon, link.b24ui?.linkLabelExternalIcon], active })"
                />
              </span>

              <slot name="link-trailing" :link="link" :active="active" />
            </slot>
          </B24LinkBase>
        </B24Link>
      </li>
    </ul>
  </Primitive>
</template>
