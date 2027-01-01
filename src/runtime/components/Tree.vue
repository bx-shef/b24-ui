<!-- eslint-disable vue/block-tag-newline -->
<script lang="ts">
import type { ComponentPublicInstance, VNode } from 'vue'
import type { TreeRootProps, TreeRootEmits, TreeItemSelectEvent, TreeItemToggleEvent } from 'reka-ui'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/tree'
import type { IconProp } from '../types/icons'
import type { DynamicSlots, GetItemKeys } from '../types/utils'
import type { ComponentConfig } from '../types/tv'

type Tree = ComponentConfig<typeof theme, AppConfig, 'tree'>

export type TreeItem = {
  /**
   * @IconComponent
   */
  icon?: IconProp
  label?: string
  /** String and numeric values are keys. Other payloads fall back to the label. */
  value?: unknown
  /**
   * @IconComponent
   */
  trailingIcon?: IconProp
  defaultExpanded?: boolean
  disabled?: boolean
  slot?: string
  children?: TreeItem[]
  onToggle?: (e: TreeItemToggleEvent<TreeItem>) => void
  onSelect?: (e: TreeItemSelectEvent<TreeItem>) => void
  class?: any
  b24ui?: Partial<Pick<Tree['slots'], 'item' | 'itemWithChildren' | 'link' | 'linkLeadingIcon' | 'linkLabel' | 'linkTrailing' | 'linkTrailingIcon' | 'listWithChildren'>>
  [key: string]: any
}

export interface TreeProps<T extends TreeItem[] = TreeItem[], M extends boolean = false> extends Pick<TreeRootProps<T>, 'expanded' | 'defaultExpanded' | 'selectionBehavior' | 'propagateSelect' | 'disabled' | 'bubbleSelect' | 'loop'> {
  /**
   * The element or component this component should render as.
   * @defaultValue 'ul'
   */
  as?: any | { root?: any, link?: any }
  /**
   * @defaultValue 'air-primary'
   */
  color?: Tree['variants']['color']
  /**
   * @defaultValue 'md'
   */
  size?: Tree['variants']['size']
  /** Return a unique key for each item. Takes precedence over valueKey. */
  getKey?: (val: T[number]) => string
  /**
   * The field used to identify the item before falling back to its label.
   * @defaultValue 'value'
   */
  valueKey?: GetItemKeys<T>
  /**
   * The key used to get the label from the item.
   * @defaultValue 'label'
   */
  labelKey?: GetItemKeys<T>
  /**
   * The icon displayed on the right side of a parent node.
   * @defaultValue icons.chevronDown
   * @IconComponent
   */
  trailingIcon?: IconProp
  /**
   * The icon displayed when a parent node is expanded.
   * @defaultValue icons.folderOpen
   * @IconComponent
   */
  expandedIcon?: IconProp
  /**
   * The icon displayed when a parent node is collapsed.
   * @defaultValue icons.folder
   * @IconComponent
   */
  collapsedIcon?: IconProp
  items?: T
  /** The controlled value of the Tree. Can be bind as `v-model`. */
  modelValue?: M extends true ? T[number][] : T[number]
  /** The value of the Tree when initially rendered. Use when you do not need to control the state of the Tree. */
  defaultValue?: M extends true ? T[number][] : T[number]
  /** Whether multiple options can be selected or not. */
  multiple?: M & boolean
  /**
   * Use nested DOM structure (children inside parents) vs flattened structure (all items at same level).
   * When `virtualize` is enabled, this is automatically set to `false`.
   * @defaultValue true
   */
  nested?: boolean
  /**
   * Enable virtualization for large lists.
   * Note: when enabled, the tree structure is flattened like if `nested` was set to `false`.
   * @defaultValue false
   */
  virtualize?: boolean | {
    /**
     * Number of items rendered outside the visible area
     * @defaultValue 12
     */
    overscan?: number
    /**
     * Estimated size (in px) of each item, or a function that returns the size for a given index
     * @defaultValue 32
     */
    estimateSize?: number | ((index: number) => number)
  }
  onSelect?: (e: TreeItemSelectEvent<T[number]>, item: T[number]) => void
  onToggle?: (e: TreeItemToggleEvent<T[number]>, item: T[number]) => void
  class?: any
  b24ui?: Tree['slots']
}

export type TreeEmits<T extends TreeItem[] = TreeItem[], M extends boolean = false> = TreeRootEmits<T[number], M>

type SlotProps<T extends TreeItem> = (props: {
  item: T
  index: number
  level: number
  expanded: boolean
  selected: boolean
  indeterminate: boolean | undefined
  handleSelect: () => void
  handleToggle: () => void
  b24ui: Tree['b24ui']
}) => VNode[]

export type TreeSlots<
  T extends TreeItem[] = TreeItem[]
> = {
  'item-wrapper'?: SlotProps<T[number]>
  'item'?: SlotProps<T[number]>
  'item-leading'?: SlotProps<T[number]>
  'item-label'?: SlotProps<T[number]>
  'item-trailing'?: SlotProps<T[number]>
} & DynamicSlots<T[number], undefined, {
  index: number
  level: number
  expanded: boolean
  b24ui: Tree['b24ui']
  selected: boolean
  indeterminate: boolean | undefined
  handleSelect: () => void
  handleToggle: () => void
}>

</script>

<script setup lang="ts" generic="T extends TreeItem[], M extends boolean = false">
import { computed, toRef, useTemplateRef } from 'vue'
import { TreeRoot, TreeItem, TreeVirtualizer } from 'reka-ui'
import { useForwardProps } from '../composables/useForwardProps'
import { createReusableTemplate } from '@vueuse/core'
import { defu } from 'defu'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { get, resolveAs, safeIcon } from '../utils'
import { getEstimateSize } from '../utils/virtualizer'
import { tv } from '../utils/tv'
import { useThemeIcons } from '../composables/useThemeIcons'

const icons = useThemeIcons()

defineOptions({ inheritAttrs: false })

const _props = withDefaults(defineProps<TreeProps<T, M>>(), {
  valueKey: 'value',
  labelKey: 'label',
  nested: true,
  virtualize: false
})
const emits = defineEmits<TreeEmits<T, M>>()
const slots = defineSlots<TreeSlots<T>>()

const props = useComponentProps<TreeProps<T, M>>('tree', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as Tree['AppConfig']

const rootProps = useForwardProps(props, ['items', 'multiple', 'expanded', 'disabled', 'propagateSelect', 'bubbleSelect', 'loop'], emits)

// eslint-disable-next-line vue/no-dupe-keys
const as = computed(() => resolveAs(props.as, { root: 'ul', link: 'button' }))

// eslint-disable-next-line vue/no-dupe-keys
const nested = computed(() => props.virtualize ? false : props.nested)

const flattenedPaddingFormula = computed(() => {
  // Mirror listWithChildren margin + itemWithChildren padding at each depth.
  const icons = { xs: 4, sm: 4, md: 5, lg: 5, xl: 6 }
  const size = props.size && Object.hasOwn(icons, props.size) ? props.size as keyof typeof icons : 'md'
  const base = size === 'xs' ? 2 : size === 'lg' || size === 'xl' ? 3 : 2.5
  const spacing = 'var(--b24ui-tree-spacing, var(--spacing, 0.25rem))'
  const padding = `var(--ui-control-px-${size}, calc(${spacing} * ${base}))`
  const icon = `var(--ui-control-icon-size-${size}, calc(${spacing} * ${icons[size]}))`
  return (level: number) => `calc(${padding} + (${padding} + ${icon} / 2 + ${spacing} * 1.5) * ${level - 1})`
})

const virtualizerProps = toRef(() => {
  if (!props.virtualize) return false

  return defu(typeof props.virtualize === 'boolean' ? {} : props.virtualize, {
    estimateSize: getEstimateSize(props.items || [], props.size || 'md')
  })
})

const [DefineTreeTemplate, ReuseTreeTemplate] = createReusableTemplate<{ items?: TreeItem[], level: number }, TreeSlots<T>>()
const [DefineItemTemplate, ReuseItemTemplate] = createReusableTemplate<{ item: TreeItem, index: number, level: number }, TreeSlots<T>>({
  props: {
    item: {
      type: Object,
      required: true
    },
    index: {
      type: Number,
      required: true
    },
    level: {
      type: Number,
      required: true
    }
  }
})

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.tree)({
  color: props.color,
  size: props.size,
  virtualize: !!props.virtualize
}))

const rootRef = useTemplateRef<ComponentPublicInstance>('rootRef')

function getItemLabel<Item extends T[number]>(item: Item): string {
  return get(item, props.labelKey as string)
}

function getItemKey<Item extends T[number]>(item: Item): string {
  const key = props.getKey?.(item)
  if (key != null) return key
  const value = get(item, props.valueKey as string)
  return typeof value === 'string' || typeof value === 'number' ? String(value) : getItemLabel(item)
}

function getDefaultOpenedItems(item: T[number]): string[] {
  const currentItem = item.defaultExpanded ? getItemKey(item) : null
  const childItems = item.children?.flatMap((child: T[number]) => getDefaultOpenedItems(child)) ?? []

  return [currentItem, ...childItems].filter(key => key != null)
}

const defaultExpanded = computed(() => props.defaultExpanded ?? props.items?.flatMap(item => getDefaultOpenedItems(item)))

defineExpose({
  get $el() {
    return rootRef.value?.$el as HTMLElement
  }
})
</script>

<!-- eslint-disable vue/no-template-shadow -->
<template>
  <DefineItemTemplate v-slot="{ item, index, level }">
    <li
      role="presentation"
      :class="!!nested && level > 1 ? b24ui.itemWithChildren({ class: [props.b24ui?.itemWithChildren, item.b24ui?.itemWithChildren] }) : b24ui.item({ class: [props.b24ui?.item, item.b24ui?.item] })"
    >
      <TreeItem
        v-slot="{ isExpanded, isSelected, isIndeterminate, handleSelect, handleToggle }"
        :level="level"
        :value="item"
        :disabled="item.disabled"
        as-child
        @toggle="(item.onToggle ?? props.onToggle)?.($event, item)"
        @select="(item.onSelect ?? props.onSelect)?.($event, item)"
      >
        <slot
          :name="((item.slot ? `${item.slot}-wrapper` : 'item-wrapper') as keyof TreeSlots<T>)"
          v-bind="{ index, level, expanded: isExpanded, selected: isSelected, indeterminate: isIndeterminate, handleSelect, handleToggle, b24ui }"
          :item="(item as Extract<T[number], { slot: string; }>)"
        >
          <component
            :is="as.link"
            :type="as.link === 'button' ? 'button' : undefined"
            :disabled="item.disabled || props.disabled"
            data-slot="link"
            :class="b24ui.link({ class: [props.b24ui?.link, item.b24ui?.link, item.class], selected: isSelected, disabled: item.disabled || props.disabled })"
            :style="!nested && level > 1 ? { paddingInlineStart: flattenedPaddingFormula(level) } : undefined"
          >
            <slot
              :name="((item.slot || 'item') as keyof TreeSlots<T>)"
              v-bind="{ index, level, expanded: isExpanded, selected: isSelected, indeterminate: isIndeterminate, handleSelect, handleToggle, b24ui }"
              :item="(item as Extract<T[number], { slot: string; }>)"
            >
              <slot
                :name="((item.slot ? `${item.slot}-leading`: 'item-leading') as keyof TreeSlots<T>)"
                v-bind="{ index, level, expanded: isExpanded, selected: isSelected, indeterminate: isIndeterminate, handleSelect, handleToggle, b24ui }"
                :item="(item as Extract<T[number], { slot: string; }>)"
              >
                <Component
                  :is="safeIcon(item.icon)"
                  v-if="safeIcon(item.icon)"
                  data-slot="linkLeadingIcon"
                  :class="b24ui.linkLeadingIcon({ class: [props.b24ui?.linkLeadingIcon, item.b24ui?.linkLeadingIcon] })"
                />
                <Component
                  :is="isExpanded ? (props.expandedIcon || icons.folderOpen) : (props.collapsedIcon || icons.folder)"
                  v-else-if="item.children?.length"
                  data-slot="linkLeadingIcon"
                  :class="b24ui.linkLeadingIcon({ class: [props.b24ui?.linkLeadingIcon, item.b24ui?.linkLeadingIcon] })"
                />
              </slot>

              <span
                v-if="getItemLabel(item) || !!slots[(item.slot ? `${item.slot}-label`: 'item-label') as keyof TreeSlots<T>]"
                data-slot="linkLabel"
                :class="b24ui.linkLabel({ class: [props.b24ui?.linkLabel, item.b24ui?.linkLabel] })"
              >
                <slot
                  :name="((item.slot ? `${item.slot}-label`: 'item-label') as keyof TreeSlots<T>)"
                  v-bind="{ index, level, expanded: isExpanded, selected: isSelected, indeterminate: isIndeterminate, handleSelect, handleToggle, b24ui }"
                  :item="(item as Extract<T[number], { slot: string; }>)"
                >
                  {{ getItemLabel(item) }}
                </slot>
              </span>

              <span
                v-if="safeIcon(item.trailingIcon) || item.children?.length || !!slots[(item.slot ? `${item.slot}-trailing`: 'item-trailing') as keyof TreeSlots<T>]"
                data-slot="linkTrailing"
                :class="b24ui.linkTrailing({ class: [props.b24ui?.linkTrailing, item.b24ui?.linkTrailing] })"
              >
                <slot
                  :name="((item.slot ? `${item.slot}-trailing`: 'item-trailing') as keyof TreeSlots<T>)"
                  v-bind="{ index, level, expanded: isExpanded, selected: isSelected, indeterminate: isIndeterminate, handleSelect, handleToggle, b24ui }"
                  :item="(item as Extract<T[number], { slot: string; }>)"
                >
                  <Component
                    :is="safeIcon(item.trailingIcon)"
                    v-if="safeIcon(item.trailingIcon)"
                    data-slot="linkTrailingIcon"
                    :class="b24ui.linkTrailingIcon({ class: [props.b24ui?.linkTrailingIcon, item.b24ui?.linkTrailingIcon] })"
                  />
                  <Component
                    :is="props.trailingIcon || icons.chevronDown"
                    v-else-if="item.children?.length"
                    data-slot="linkTrailingIcon"
                    :class="b24ui.linkTrailingIcon({ class: [props.b24ui?.linkTrailingIcon, item.b24ui?.linkTrailingIcon] })"
                  />
                </slot>
              </span>
            </slot>
          </component>
        </slot>

        <ul
          v-if="nested && item.children?.length && isExpanded"
          role="group"
          data-slot="listWithChildren"
          :class="b24ui.listWithChildren({ class: [props.b24ui?.listWithChildren, item.b24ui?.listWithChildren] })"
        >
          <ReuseTreeTemplate :items="item.children" :level="level + 1" />
        </ul>
      </TreeItem>
    </li>
  </DefineItemTemplate>

  <DefineTreeTemplate v-slot="{ items, level }">
    <ReuseItemTemplate v-for="(item, index) in items" :key="`${level}-${index}`" :item="item" :index="index" :level="level" />
  </DefineTreeTemplate>

  <TreeRoot
    ref="rootRef"
    v-slot="{ flattenItems }"
    data-slot="root"
    v-bind="{ ...rootProps, ...$attrs }"
    :as="as.root"
    :model-value="props.modelValue"
    :default-value="props.defaultValue"
    :class="b24ui.root({ class: [props.b24ui?.root, props.class] })"
    :get-key="getItemKey"
    :default-expanded="defaultExpanded"
    :selection-behavior="props.selectionBehavior"
  >
    <TreeVirtualizer
      v-if="!!props.virtualize"
      v-slot="{ item, virtualItem }"
      :text-content="item => getItemLabel(item.value)"
      v-bind="virtualizerProps"
    >
      <ReuseItemTemplate :item="item.value" :index="virtualItem.index" :level="item.level" />
    </TreeVirtualizer>

    <template v-else-if="!nested">
      <ReuseItemTemplate
        v-for="(item, index) in flattenItems"
        :key="item._id"
        :item="item.value"
        :index="index"
        :level="item.level"
      />
    </template>

    <ReuseTreeTemplate v-else :items="props.items" :level="1" />
  </TreeRoot>
</template>
