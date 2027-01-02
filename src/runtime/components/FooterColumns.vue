<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/footer-columns'
import type { IconProp } from '../types/icons'
import type { LinkProps } from './Link.vue'
import type { ComponentConfig } from '../types/tv'

type FooterColumns = ComponentConfig<typeof theme, AppConfig, 'footerColumns'>

export interface FooterColumnLink extends Omit<LinkProps, 'b24ui' | 'custom' | 'isAction'> {
  label: string
  /**
   * @IconComponent
   */
  icon?: IconProp
  class?: any
  b24ui?: Partial<Pick<FooterColumns['slots'], 'item' | 'link' | 'linkLabel' | 'linkLabelExternalIcon' | 'linkLeadingIcon'>>
}

export interface FooterColumn<T extends FooterColumnLink = FooterColumnLink> {
  label: string
  children?: T[]
}

export interface FooterColumnsProps<T extends FooterColumnLink = FooterColumnLink> {
  /**
   * The element or component this component should render as.
   * @defaultValue 'nav'
   */
  as?: any | { root?: any, label?: any }
  class?: any
  columns?: FooterColumn<T>[]
  b24ui?: FooterColumns['slots']
}

type SlotProps<T> = (props: { link: T, active: boolean, b24ui: FooterColumns['b24ui'] }) => VNode[]

export interface FooterColumnsSlots<T extends FooterColumnLink = FooterColumnLink> {
  'start'?(props?: {}): VNode[]
  'left'?(props?: {}): VNode[]
  'default'?(props?: {}): VNode[]
  'end'?(props?: {}): VNode[]
  'right'?(props?: {}): VNode[]
  'column-label'?: (props: { column: FooterColumn<T> }) => VNode[]
  'link'?: SlotProps<T>
  'link-leading'?: SlotProps<T>
  'link-label'?(props: { link: T, active: boolean }): VNode[]
  'link-trailing'?(props: { link: T, active: boolean }): VNode[]
}
</script>

<script setup lang="ts" generic="T extends FooterColumnLink">
import { computed } from 'vue'
import { Primitive } from 'reka-ui'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { pickLinkProps } from '../utils/link'
import { resolveAs, safeIcon } from '../utils'
import { tv } from '../utils/tv'
import { useThemeIcons } from '../composables/useThemeIcons'
import B24Link from './Link.vue'
import B24LinkBase from './LinkBase.vue'

const icons = useThemeIcons()

const _props = defineProps<FooterColumnsProps<T>>()
const slots = defineSlots<FooterColumnsSlots<T>>()

const props = useComponentProps<FooterColumnsProps<T>>('footerColumns', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as FooterColumns['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const as = computed(() => resolveAs(props.as, { root: 'nav', label: 'h3' }))

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.footerColumns)())
</script>

<template>
  <Primitive :as="as.root" data-slot="root" :class="b24ui.root({ class: [props.b24ui?.root, props.class] })">
    <div v-if="!!(slots.start || slots.left)" data-slot="left" :class="b24ui.left({ class: [props.b24ui?.left, b24ui.start({ class: props.b24ui?.start })] })">
      <slot :name="slots.start ? 'start' : 'left'" />
    </div>

    <div v-if="!!slots.default || props.columns?.length" data-slot="center" :class="b24ui.center({ class: props.b24ui?.center })">
      <slot>
        <div v-for="(column, index) in props.columns" :key="index">
          <Primitive :as="as.label" data-slot="label" :class="b24ui.label({ class: props.b24ui?.label })">
            <slot name="column-label" :column="column">
              {{ column.label }}
            </slot>
          </Primitive>

          <ul data-slot="list" :class="b24ui.list({ class: props.b24ui?.list })">
            <li v-for="(link, linkIndex) in column.children" :key="linkIndex" data-slot="item" :class="b24ui.item({ class: [props.b24ui?.item, link.b24ui?.item] })">
              <B24Link v-slot="{ active, ...slotProps }" v-bind="pickLinkProps(link)" custom>
                <B24LinkBase v-bind="slotProps" data-slot="link" :class="b24ui.link({ class: [props.b24ui?.link, link.b24ui?.link, link.class], active })">
                  <slot name="link" :link="(link as T)" :active="active" :b24ui="b24ui">
                    <slot name="link-leading" :link="(link as T)" :active="active" :b24ui="b24ui">
                      <Component
                        :is="safeIcon(link.icon)"
                        v-if="safeIcon(link.icon)"
                        data-slot="linkLeadingIcon"
                        :class="b24ui.linkLeadingIcon({ class: [props.b24ui?.linkLeadingIcon, link.b24ui?.linkLeadingIcon], active })"
                      />
                    </slot>

                    <span v-if="link.label || !!slots['link-label']" data-slot="linkLabel" :class="b24ui.linkLabel({ class: [props.b24ui?.linkLabel, link.b24ui?.linkLabel], active })">
                      <slot name="link-label" :link="(link as T)" :active="active">
                        {{ (link as T).label }}
                      </slot>
                    </span>

                    <slot name="link-trailing" :link="(link as T)" :active="active">
                      <Component
                        :is="icons.external"
                        v-if="link.target === '_blank'"
                        data-slot="linkLabelExternalIcon"
                        :class="b24ui.linkLabelExternalIcon({ class: [props.b24ui?.linkLabelExternalIcon, link.b24ui?.linkLabelExternalIcon], active })"
                      />
                    </slot>
                  </slot>
                </B24LinkBase>
              </B24Link>
            </li>
          </ul>
        </div>
      </slot>
    </div>

    <div v-if="!!(slots.end || slots.right)" data-slot="right" :class="b24ui.right({ class: [props.b24ui?.right, b24ui.end({ class: props.b24ui?.end })] })">
      <slot :name="slots.end ? 'end' : 'right'" />
    </div>
  </Primitive>
</template>
