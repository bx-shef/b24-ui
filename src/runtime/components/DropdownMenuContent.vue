<!-- eslint-disable vue/block-tag-newline -->
<script lang="ts">
import type { DropdownMenuContentProps as RekaDropdownMenuContentProps, DropdownMenuContentEmits as RekaDropdownMenuContentEmits, DropdownMenuArrowProps } from 'reka-ui'
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type theme from '#build/b24ui/dropdown-menu'
import type { IconProp } from '../types/icons'
import type { AvatarProps } from './Avatar.vue'
import type { DropdownMenuItem, DropdownMenuSlots } from './DropdownMenu.vue'
import type { InputProps } from './Input.vue'
import type { KbdProps } from './Kbd.vue'
import type { ArrayOrNested, GetItemKeys, NestedItem, DynamicSlots, MergeTypes } from '../types/utils'
import type { ComponentConfig } from '../types/tv'

type DropdownMenu = ComponentConfig<typeof theme, AppConfig, 'dropdownMenu'>

// @memo we not use: size
interface DropdownMenuContentProps<T extends ArrayOrNested<DropdownMenuItem>> extends Omit<RekaDropdownMenuContentProps, 'as' | 'asChild' | 'forceMount'> {
  items?: T
  /**
   * Display an arrow alongside the menu.
   * @defaultValue false
   */
  arrow?: boolean | Omit<DropdownMenuArrowProps, 'as' | 'asChild'>
  portal?: boolean | string | HTMLElement
  labelKey: GetItemKeys<T>
  descriptionKey: GetItemKeys<T>
  /**
   * @IconComponent
   */
  checkedIcon?: IconProp
  /**
   * @IconComponent
   */
  externalIcon?: boolean | IconProp
  filter?: boolean | Omit<InputProps, 'modelValue' | 'defaultValue'>
  filterFields?: string[]
  ignoreFilter?: boolean
  searchTerm?: string
  class?: any
  b24ui: DropdownMenu['b24ui']
  b24uiOverride?: DropdownMenu['slots']
}

interface DropdownMenuContentEmits extends RekaDropdownMenuContentEmits {
  'update:searchTerm': [value: string]
}

type DropdownMenuContentSlots<
  A extends ArrayOrNested<DropdownMenuItem> = ArrayOrNested<DropdownMenuItem>,
  T extends NestedItem<A> = NestedItem<A>
> = Pick<DropdownMenuSlots<A>, 'item' | 'item-leading' | 'item-label' | 'item-description' | 'item-trailing' | 'empty' | 'content-top' | 'content-bottom'> & {
  default?(props?: {}): VNode[]
}
& DynamicSlots<MergeTypes<T>, 'label' | 'description', { active: boolean, index: number }>
& DynamicSlots<MergeTypes<T>, 'leading' | 'trailing', { active: boolean, index: number, b24ui: DropdownMenu['b24ui'] }>
</script>

<script setup lang="ts" generic="T extends ArrayOrNested<DropdownMenuItem>">
import { computed, ref, toRef, useTemplateRef, watch } from 'vue'
import { defu } from 'defu'
import { DropdownMenuPortal, DropdownMenuContent, DropdownMenuItem as RekaDropdownMenuItem, DropdownMenuGroup, DropdownMenuSeparator, DropdownMenuCheckboxItem, DropdownMenuItemIndicator, DropdownMenuLabel, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuFilter, DropdownMenuArrow, injectDropdownMenuRootContext } from 'reka-ui'
import { reactiveOmit, createReusableTemplate } from '@vueuse/core'
// import { useAppConfig } from '#imports'
import { FieldGroupReset } from '../composables/useFieldGroup'
import { useFilter } from '../composables/useFilter'
import { useLocale } from '../composables/useLocale'
import { usePortal } from '../composables/usePortal'
import { omit, get, isArrayOfArray, safeIcon } from '../utils'
import { pickLinkProps } from '../utils/link'
import { subMenuContent } from '../utils/menu'
import { useComponentProps } from '../composables/useComponentProps'
import { useForwardProps } from '../composables/useForwardProps'
import { useThemeIcons } from '../composables/useThemeIcons'
import B24LinkBase from './LinkBase.vue'
import B24Link from './Link.vue'
import B24Avatar from './Avatar.vue'
import B24Input from './Input.vue'
import B24Kbd from './Kbd.vue'

const icons = useThemeIcons()

const DropdownMenu = { Portal: DropdownMenuPortal, Content: DropdownMenuContent, Item: RekaDropdownMenuItem, Group: DropdownMenuGroup, Separator: DropdownMenuSeparator, CheckboxItem: DropdownMenuCheckboxItem, ItemIndicator: DropdownMenuItemIndicator, Label: DropdownMenuLabel, Sub: DropdownMenuSub, SubContent: DropdownMenuSubContent, SubTrigger: DropdownMenuSubTrigger, Filter: DropdownMenuFilter }

defineOptions({ inheritAttrs: false })

const _props = defineProps<DropdownMenuContentProps<T>>()
const emits = defineEmits<DropdownMenuContentEmits>()
const slots = defineSlots<DropdownMenuContentSlots<T>>()

const props = useComponentProps<DropdownMenuContentProps<T>>('dropdownMenu', _props)

const { t, dir } = useLocale()
// const appConfig = useAppConfig()
const { filterGroups } = useFilter()

const _searchTerm = ref('')
// eslint-disable-next-line vue/no-dupe-keys
const searchTerm = computed({
  get: () => props.searchTerm ?? _searchTerm.value,
  set: (value: string) => {
    _searchTerm.value = value
    emits('update:searchTerm', value)
  }
})

const filterProps = (filter: DropdownMenuItem['filter']) => defu(filter, { placeholder: t('dropdownMenu.search'), variant: 'none' }) as Omit<InputProps, 'modelValue' | 'defaultValue'>
const inputProps = toRef(() => filterProps(props.filter))
const inputRef = useTemplateRef<{ inputRef?: HTMLInputElement }>('inputRef')

// With `unmountOnHide: false` the content stays mounted while closed, so the input's
// `autofocus` only runs on the first open. Focus it again on each open, after Reka's own focus.
function onOpenAutoFocus(event: Event) {
  if (!props.filter || inputProps.value.autofocus === false || event.defaultPrevented) {
    return
  }

  setTimeout(() => inputRef.value?.inputRef?.focus(), inputProps.value.autofocusDelay ?? 0)
}

// Only the root participates in v-model. Discard descendants when a branch closes.
const terms = ref(new Map<string, string>())
const termFor = (path: string) => path ? terms.value.get(path) ?? '' : searchTerm.value
function setTerm(path: string, value: string) {
  if (path) terms.value.set(path, value)
  else searchTerm.value = value
}

function clearBranch(path: string) {
  for (const key of terms.value.keys()) {
    if (key.startsWith(path + '/')) terms.value.delete(key)
  }
}

watch(injectDropdownMenuRootContext().open, () => terms.value.clear())

const portalProps = usePortal(toRef(() => props.portal))
// @memo we not use^ loadingIcon, size
// `arrow` is ours, not reka's: no interface in the `DropdownMenuContent` ->
// `MenuContentProps` -> `PopperContentProps` chain declares it (only `arrowPadding`
// and `hideShiftedArrow`). Left in, it reached the content root as an attribute --
// `arrow="true"` for the boolean form, `arrow="[object Object]"` for the object one.
// The arrow itself reads `props.arrow` directly, so omitting it here changes nothing.
const contentProps = useForwardProps(reactiveOmit(props, 'arrow', 'items', 'portal', 'labelKey', 'descriptionKey', 'checkedIcon', 'externalIcon', 'filter', 'filterFields', 'ignoreFilter', 'searchTerm', 'class', 'b24ui', 'b24uiOverride'), emits)
const arrowProps = toRef(() => defu(typeof props.arrow === 'boolean' ? {} : props.arrow, { width: 20, height: 10 }) as DropdownMenuArrowProps)

const [DefineItemTemplate, ReuseItemTemplate] = createReusableTemplate<{ item: DropdownMenuItem, active?: boolean, index: number }>()

const childrenIcon = computed(() => dir.value === 'rtl' ? icons.chevronLeft : icons.chevronRight)
function groups(items?: ArrayOrNested<DropdownMenuItem>): DropdownMenuItem[][] {
  if (!items?.length) return []
  return isArrayOfArray(items) ? items : [items]
}

interface Level {
  path: string
  groups: DropdownMenuItem[][]
  content: Record<string, any>
  contentClass?: any
  filter?: DropdownMenuItem['filter']
  filterFields?: string[]
  ignoreFilter?: boolean
}

const [DefineContentTemplate, ReuseContentTemplate] = createReusableTemplate<Level>({ inheritAttrs: false })

const isStructuralItem = (item: DropdownMenuItem) => !!item.type && ['label', 'separator'].includes(item.type)

function visibleGroups(items: DropdownMenuItem[][], term: string, fields?: string[], ignore?: boolean) {
  if (!term || ignore) return items
  return filterGroups(items, term, {
    fields: fields?.length ? fields : [props.labelKey] as string[],
    isStructural: isStructuralItem
  })
}

const rootGroups = computed(() => visibleGroups(groups(props.items), props.filter ? searchTerm.value : '', props.filterFields, props.ignoreFilter))
const hasItems = (items: DropdownMenuItem[][]) => items.some(group => group.some(item => !isStructuralItem(item)))

function childLevel(level: Level, item: DropdownMenuItem, path: string): Level {
  const filterFields = item.filterFields || level.filterFields
  const ignoreFilter = item.ignoreFilter ?? level.ignoreFilter
  return {
    path,
    filterFields,
    ignoreFilter,
    filter: item.filter,
    groups: visibleGroups(groups(item.children), item.filter ? termFor(path) : '', filterFields, ignoreFilter),
    contentClass: item.b24ui?.content,
    content: { align: 'start', alignOffset: -4, sideOffset: 3, ...subMenuContent(item.content) }
  }
}
</script>

<template>
  <DefineItemTemplate v-slot="{ item, active = false, index }">
    <slot
      :name="((item.slot || 'item') as keyof DropdownMenuContentSlots<T>)"
      :item="(item as Extract<NestedItem<T>, { slot: string; }>)"
      :active="active"
      :index="index"
      :b24ui="props.b24ui"
    >
      <slot
        :name="((item.slot ? `${item.slot}-leading`: 'item-leading') as keyof DropdownMenuContentSlots<T>)"
        :item="(item as Extract<NestedItem<T>, { slot: string; }>)"
        :active="active"
        :index="index"
        :b24ui="props.b24ui"
      >
        <B24Avatar
          v-if="item.avatar"
          :size="((item.b24ui?.itemLeadingAvatarSize || props.b24uiOverride?.itemLeadingAvatarSize || props.b24ui.itemLeadingAvatarSize()) as AvatarProps['size'])"
          v-bind="item.avatar"
          data-slot="itemLeadingAvatar"
          :class="props.b24ui.itemLeadingAvatar({ class: [props.b24uiOverride?.itemLeadingAvatar, item.b24ui?.itemLeadingAvatar], active })"
        />
        <Component
          :is="safeIcon(item.icon)"
          v-else-if="item.target === '_blank' && props.externalIcon !== false && !item.loading && !item.children?.length && safeIcon(item.icon)"
          data-slot="itemLeadingIcon"
          :class="props.b24ui.itemLeadingIcon({ class: [props.b24uiOverride?.itemLeadingIcon, item.b24ui?.itemLeadingIcon], color: item?.color, active })"
        />
      </slot>

      <span
        v-if="(get(item, props.labelKey as string) || !!slots[(item.slot ? `${item.slot}-label`: 'item-label') as keyof DropdownMenuSlots<T>]) || (get(item, props.descriptionKey as string) || !!slots[(item.slot ? `${item.slot}-description`: 'item-description') as keyof DropdownMenuSlots<T>])"
        data-slot="itemWrapper"
        :class="props.b24ui.itemWrapper({ class: [props.b24uiOverride?.itemWrapper, item.b24ui?.itemWrapper] })"
      >
        <span data-slot="itemLabel" :class="props.b24ui.itemLabel({ class: [props.b24uiOverride?.itemLabel, item.b24ui?.itemLabel], active })">
          <slot :name="((item.slot ? `${item.slot}-label`: 'item-label') as keyof DropdownMenuContentSlots<T>)" :item="(item as Extract<NestedItem<T>, { slot: string; }>)" :active="active" :index="index">
            {{ get(item, props.labelKey as string) }}
          </slot>
        </span>

        <span
          v-if="get(item, props.descriptionKey as string) || !!slots[(item.slot ? `${item.slot}-description`: 'item-description') as keyof DropdownMenuContentSlots<T>]"
          data-slot="itemDescription"
          :class="props.b24ui.itemDescription({ class: [props.b24uiOverride?.itemDescription, item.b24ui?.itemDescription] })"
        >
          <slot
            :name="((item.slot ? `${item.slot}-description`: 'item-description') as keyof DropdownMenuContentSlots<T>)"
            :item="(item as Extract<NestedItem<T>, { slot: string; }>)"
            :active="active"
            :index="index"
          >
            {{ get(item, props.descriptionKey as string) }}
          </slot>
        </span>
      </span>

      <span data-slot="itemTrailing" :class="props.b24ui.itemTrailing({ class: [props.b24uiOverride?.itemTrailing, item.b24ui?.itemTrailing] })">
        <DropdownMenu.ItemIndicator as-child>
          <Component
            :is="props.checkedIcon || icons.check"
            data-slot="itemTrailingIcon"
            :class="props.b24ui.itemTrailingIcon({ class: [props.b24uiOverride?.itemTrailingIcon, item.b24ui?.itemTrailingIcon], color: item?.color })"
          />
        </DropdownMenu.ItemIndicator>

        <slot
          :name="((item.slot ? `${item.slot}-trailing`: 'item-trailing') as keyof DropdownMenuContentSlots<T>)"
          :item="(item as Extract<NestedItem<T>, { slot: string; }>)"
          :active="active"
          :index="index"
          :b24ui="props.b24ui"
        >
          <Component
            :is="icons.loading"
            v-if="item.loading"
            data-slot="itemLeadingIcon"
            :class="props.b24ui.itemLeadingIcon({ class: [props.b24uiOverride?.itemLeadingIcon, item.b24ui?.itemLeadingIcon], color: item?.color, loading: true })"
          />
          <Component
            :is="childrenIcon"
            v-else-if="item.children?.length"
            data-slot="itemTrailingIcon"
            :class="props.b24ui.itemTrailingIcon({ class: [props.b24uiOverride?.itemTrailingIcon, item.b24ui?.itemTrailingIcon], color: item?.color, active })"
          />
          <Component
            :is="typeof props.externalIcon !== 'boolean' ? props.externalIcon : icons.external"
            v-else-if="item.target === '_blank' && props.externalIcon !== false"
            data-slot="itemLabelExternalIcon"
            :class="props.b24ui.itemLabelExternalIcon({ class: [props.b24uiOverride?.itemLabelExternalIcon, item.b24ui?.itemLabelExternalIcon], color: item?.color, active })"
          />
          <Component
            :is="safeIcon(item.icon)"
            v-else-if="safeIcon(item.icon)"
            data-slot="itemLeadingIcon"
            :class="props.b24ui.itemLeadingIcon({ class: [props.b24uiOverride?.itemLeadingIcon, item.b24ui?.itemLeadingIcon], color: item?.color, active })"
          />
          <span v-else-if="item.kbds?.length" data-slot="itemTrailingKbds" :class="props.b24ui.itemTrailingKbds({ class: [props.b24uiOverride?.itemTrailingKbds, item.b24ui?.itemTrailingKbds] })">
            <B24Kbd v-for="(kbd, kbdIndex) in item.kbds" :key="kbdIndex" :size="((item.b24ui?.itemTrailingKbdsSize || props.b24uiOverride?.itemTrailingKbdsSize || props.b24ui.itemTrailingKbdsSize()) as KbdProps['size'])" v-bind="typeof kbd === 'string' ? { value: kbd } : kbd" />
          </span>
        </slot>
      </span>
    </slot>
  </DefineItemTemplate>

  <DefineContentTemplate v-slot="level">
    <DropdownMenu.Portal v-bind="portalProps">
      <FieldGroupReset>
        <component
          :is="!!level.path ? DropdownMenu.SubContent : DropdownMenu.Content"
          data-slot="content"
          :class="props.b24ui.content({ class: [props.b24uiOverride?.content, level.contentClass, level.content.class] })"
          v-bind="omit(level.content, ['class'])"
          @open-auto-focus="!level.path && onOpenAutoFocus($event)"
        >
          <DropdownMenu.Filter v-if="!!level.filter" :model-value="termFor(level.path)" as-child @update:model-value="setTerm(level.path, $event)">
            <B24Input
              :ref="level.path ? undefined : 'inputRef'"
              no-border
              autofocus
              autocomplete="off"
              size="md"
              v-bind="level.path ? filterProps(level.filter) : inputProps"
              data-slot="input"
              :class="props.b24ui.input({ class: props.b24uiOverride?.filter || props.b24uiOverride?.input })"
              @change.stop
            />
          </DropdownMenu.Filter>

          <slot name="content-top" :sub="!!level.path" />

          <div v-if="!termFor(level.path) || hasItems(level.groups)" role="presentation" data-slot="viewport" :class="props.b24ui.viewport({ class: props.b24uiOverride?.viewport })">
            <DropdownMenu.Group
              v-for="(group, groupIndex) in level.groups"
              :key="`group-${groupIndex}`"
              data-slot="group"
              :class="props.b24ui.group({ class: props.b24uiOverride?.group })"
            >
              <template v-for="(item, index) in group" :key="`group-${groupIndex}-${index}`">
                <DropdownMenu.Label v-if="item.type === 'label'" data-slot="label" :class="props.b24ui.label({ class: [props.b24uiOverride?.label, item.b24ui?.label, item.class] })">
                  <ReuseItemTemplate :item="item" :index="index" />
                </DropdownMenu.Label>
                <DropdownMenu.Separator v-else-if="item.type === 'separator'" data-slot="separator" :class="props.b24ui.separator({ class: [props.b24uiOverride?.separator, item.b24ui?.separator, item.class] })" />
                <DropdownMenu.Sub
                  v-else-if="item?.children?.length"
                  :open="item.open"
                  :default-open="item.defaultOpen"
                  @update:open="!$event && clearBranch(`${level.path}/${groupIndex}-${index}`)"
                >
                  <DropdownMenu.SubTrigger
                    as="button"
                    type="button"
                    :disabled="item.disabled"
                    :text-value="get(item, props.labelKey as string)"
                    data-slot="item"
                    :class="props.b24ui.item({ class: [props.b24uiOverride?.item, item.b24ui?.item, item.class], color: item?.color })"
                  >
                    <ReuseItemTemplate :item="item" :index="index" />
                  </DropdownMenu.SubTrigger>

                  <ReuseContentTemplate v-bind="childLevel(level, item, `${level.path}/${groupIndex}-${index}`)" />
                </DropdownMenu.Sub>
                <DropdownMenu.CheckboxItem
                  v-else-if="item.type === 'checkbox'"
                  :model-value="item.checked"
                  :disabled="item.disabled"
                  :text-value="get(item, props.labelKey as string)"
                  data-slot="item"
                  :class="props.b24ui.item({ class: [props.b24uiOverride?.item, item.b24ui?.item, item.class], color: item?.color })"
                  @update:model-value="item.onUpdateChecked"
                  @select="item.onSelect"
                >
                  <ReuseItemTemplate :item="item" :index="index" />
                </DropdownMenu.CheckboxItem>
                <B24Link v-else v-slot="{ active, ...slotProps }" v-bind="pickLinkProps(item as Omit<DropdownMenuItem, 'type'>)" custom>
                  <DropdownMenu.Item
                    as-child
                    :disabled="item.disabled"
                    :text-value="get(item, props.labelKey as string)"
                    @select="item.onSelect"
                  >
                    <B24LinkBase
                      v-bind="slotProps"
                      data-slot="item"
                      :class="props.b24ui.item({ class: [props.b24uiOverride?.item, item.b24ui?.item, item.class], color: item?.color, active })"
                    >
                      <ReuseItemTemplate :item="item" :active="active" :index="index" />
                    </B24LinkBase>
                  </DropdownMenu.Item>
                </B24Link>
              </template>
            </DropdownMenu.Group>
          </div>

          <div v-if="termFor(level.path) && !hasItems(level.groups)" data-slot="empty" :class="props.b24ui.empty({ class: props.b24uiOverride?.empty })">
            <slot name="empty" :search-term="termFor(level.path)">
              {{ t('dropdownMenu.noMatch', { searchTerm: termFor(level.path) }) }}
            </slot>
          </div>

          <slot v-if="!level.path" />
          <DropdownMenuArrow v-else-if="!!props.arrow" v-bind="arrowProps" data-slot="arrow" :class="props.b24ui.arrow({ class: props.b24uiOverride?.arrow })" />

          <slot name="content-bottom" :sub="!!level.path" />
        </component>
      </FieldGroupReset>
    </DropdownMenu.Portal>
  </DefineContentTemplate>

  <ReuseContentTemplate
    path=""
    :groups="rootGroups"
    :filter="props.filter"
    :filter-fields="props.filterFields"
    :ignore-filter="props.ignoreFilter"
    :content="contentProps"
    :content-class="props.class"
  />
</template>
