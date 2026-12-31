<!-- eslint-disable vue/block-tag-newline -->
<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/pricing-table'
import type { PricingPlanProps } from './PricingPlan.vue'
import type { ComponentConfig } from '../types/tv'

type PricingTable = ComponentConfig<typeof theme, AppConfig, 'pricingTable'>

type DynamicSlots<T extends { id: string }, S extends string | undefined = undefined> = {
  [K in T['id'] as K extends string
    ? S extends string
      ? (K | `${K}-${S}`)
      : K
    : never
  ]?: (props: { tier: Extract<T, { id: K extends `${infer Base}-${S}` ? Base : K }> }) => VNode[]
}

type FeatureDynamicSlots<T extends PricingTableSectionFeature, S extends string | undefined = undefined> = {
  [K in (T['id'] extends string ? T['id'] : string) as K extends string
    ? S extends string
      ? (`feature-${K}` | `feature-${K}-${S}`)
      : `feature-${K}`
    : never
  ]?: (props: { feature: T, tier: PricingTableTier, section: PricingTableSection }) => VNode[]
}

type SectionDynamicSlots<T extends PricingTableSection, S extends string | undefined = undefined> = {
  [K in (T['id'] extends string ? T['id'] : string) as K extends string
    ? S extends string
      ? (`section-${K}` | `section-${K}-${S}`)
      : `section-${K}`
    : never
  ]?: (props: { section: T }) => VNode[]
}

export type PricingTableTier = Pick<PricingPlanProps, 'title' | 'description' | 'badge' | 'billingCycle' | 'billingPeriod' | 'price' | 'discount' | 'button' | 'highlight'> & {
  id: string
  [key: string]: any
}

export type PricingTableSectionFeature<T extends PricingTableTier = PricingTableTier> = {
  id?: string
  title: string
  tiers?: {
    [K in Extract<T['id'], string>]: boolean | number | string
  } & Record<string, boolean | number | string>
}

export interface PricingTableSection<T extends PricingTableTier = PricingTableTier> {
  id?: string
  title: string
  features: PricingTableSectionFeature<T>[]
}

export interface PricingTableProps<T extends PricingTableTier = PricingTableTier> {
  /**
   * The element or component this component should render as.
   * @defaultValue 'div'
   */
  as?: any
  /**
   * The caption to display above the table.
   * @defaultValue t('pricingTable.caption')
   */
  caption?: string
  /**
   * The pricing tiers to display in the table.
   * Each tier represents a pricing plan with its own title, description, price, and features.
   */
  tiers: T[]
  /**
   * The sections of features to display in the table.
   * Each section contains a title and a list of features with their availability in each tier.
   */
  sections: PricingTableSection<T>[]
  class?: any
  b24ui?: PricingTable['slots']
}

type SlotProps<T extends PricingTableTier> = (props: { tier: T }) => VNode[]

export type PricingTableSlots<T extends PricingTableTier = PricingTableTier> = {
  'caption'?: (props?: {}) => VNode[]
  'tier'?: SlotProps<T>
  'tier-title'?: SlotProps<T>
  'tier-description'?: SlotProps<T>
  'tier-badge'?: SlotProps<T>
  'tier-button'?: SlotProps<T>
  'tier-billing'?: SlotProps<T>
  'tier-discount'?: SlotProps<T>
  'tier-price'?: SlotProps<T>
  'section-title'?: (props: { section: PricingTableSection<T> }) => VNode[]
  'feature-title'?: (props: { feature: PricingTableSectionFeature<T>, section: PricingTableSection<T> }) => VNode[]
  'feature-value'?: (props: { feature: PricingTableSectionFeature<T>, tier: T, section: PricingTableSection<T> }) => VNode[]
} & DynamicSlots<T, 'title' | 'description' | 'badge' | 'button' | 'billing' | 'discount' | 'price'>
& FeatureDynamicSlots<PricingTableSectionFeature<T>, 'title' | 'value'>
& SectionDynamicSlots<PricingTableSection<T>, 'title'>

</script>

<script setup lang="ts" generic="T extends PricingTableTier">
import { computed } from 'vue'
import { Primitive } from 'reka-ui'
import { createReusableTemplate } from '@vueuse/core'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { useLocale } from '../composables/useLocale'
import { tv } from '../utils/tv'
import { useThemeIcons } from '../composables/useThemeIcons'
import B24Badge from './Badge.vue'
import B24Button from './Button.vue'

const icons = useThemeIcons()

defineOptions({ inheritAttrs: false })

const _props = defineProps<PricingTableProps<T>>()
const slots = defineSlots<PricingTableSlots<T>>()

const props = useComponentProps<PricingTableProps<T>>('pricingTable', _props, theme)

const { t } = useLocale()
const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as PricingTable['AppConfig']

const formatSlotName = (item: { id?: string, title: string }): string => {
  if (item.id) return item.id

  return item.title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.pricingTable)())

const [DefineTierTemplate, ReuseTierTemplate] = createReusableTemplate<{ tier: PricingTableTier }>({
  props: {
    tier: Object
  }
})
const [DefineFeatureTemplate, ReuseFeatureTemplate] = createReusableTemplate<{ tier: PricingTableTier, feature: PricingTableSectionFeature<T> }>({
  props: {
    tier: Object,
    feature: Object
  }
})
</script>

<template>
  <DefineTierTemplate v-slot="{ tier }">
    <div data-slot="tierWrapper" :class="b24ui.tierWrapper({ class: props.b24ui?.tierWrapper })">
      <slot :name="(tier.id as keyof PricingTableSlots<T>)" :tier="(tier as T)">
        <slot name="tier" :tier="(tier as T)">
          <div data-slot="tierTitleWrapper" :class="b24ui.tierTitleWrapper({ class: props.b24ui?.tierTitleWrapper })">
            <div data-slot="tierTitle" :class="b24ui.tierTitle({ class: props.b24ui?.tierTitle })">
              <slot :name="(`${tier.id}-title` as keyof PricingTableSlots<T>)" :tier="tier">
                <slot name="tier-title" :tier="(tier as T)">
                  {{ tier.title }}
                </slot>
              </slot>
            </div>

            <slot :name="(`${tier.id}-badge` as keyof PricingTableSlots<T>)" :tier="tier">
              <slot name="tier-badge" :tier="(tier as T)">
                <B24Badge
                  v-if="tier.badge"
                  color="air-secondary"
                  v-bind="typeof tier.badge === 'string' ? { label: tier.badge } : tier.badge"
                  data-slot="tierBadge"
                  :class="b24ui.tierBadge({ class: props.b24ui?.tierBadge })"
                />
              </slot>
            </slot>
          </div>

          <div data-slot="tierDescription" :class="b24ui.tierDescription({ class: props.b24ui?.tierDescription })">
            <slot :name="(`${tier.id}-description` as keyof PricingTableSlots<T>)" :tier="tier">
              <slot name="tier-description" :tier="(tier as T)">
                {{ tier.description }}
              </slot>
            </slot>
          </div>

          <div data-slot="tierPriceWrapper" :class="b24ui.tierPriceWrapper({ class: props.b24ui?.tierPriceWrapper })">
            <div v-if="(tier.discount && tier.price) || !!slots[(`${tier.id}-discount` as keyof PricingTableSlots<T>)] || !!slots['tier-discount']" data-slot="tierDiscount" :class="b24ui.tierDiscount({ class: props.b24ui?.tierDiscount })">
              <slot :name="(`${tier.id}-discount` as keyof PricingTableSlots<T>)" :tier="tier">
                <slot name="tier-discount" :tier="(tier as T)">
                  {{ tier.price }}
                </slot>
              </slot>
            </div>

            <div v-if="(tier.discount || tier.price) || !!slots[(`${tier.id}-price` as keyof PricingTableSlots<T>)] || !!slots['tier-price']" data-slot="tierPrice" :class="b24ui.tierPrice({ class: props.b24ui?.tierPrice })">
              <slot :name="(`${tier.id}-price` as keyof PricingTableSlots<T>)" :tier="tier">
                <slot name="tier-price" :tier="(tier as T)">
                  {{ tier.discount || tier.price }}
                </slot>
              </slot>
            </div>

            <div v-if="tier.billingCycle || tier.billingPeriod || !!slots[(`${tier.id}-billing` as keyof PricingTableSlots<T>)] || !!slots['tier-billing']" data-slot="tierBilling" :class="b24ui.tierBilling({ class: props.b24ui?.tierBilling })">
              <slot :name="(`${tier.id}-billing` as keyof PricingTableSlots<T>)" :tier="tier">
                <slot name="tier-billing" :tier="(tier as T)">
                  <span data-slot="tierBillingPeriod" :class="b24ui.tierBillingPeriod({ class: props.b24ui?.tierBillingPeriod })">
                    {{ tier.billingPeriod || '&nbsp;' }}
                  </span>

                  <span v-if="tier.billingCycle" data-slot="tierBillingCycle" :class="b24ui.tierBillingCycle({ class: props.b24ui?.tierBillingCycle })">
                    {{ tier.billingCycle }}
                  </span>
                </slot>
              </slot>
            </div>
          </div>

          <div v-if="!!slots[(`${tier.id}-button` as keyof PricingTableSlots<T>)] || !!slots['tier-button'] || tier.button" data-slot="tierButton" :class="b24ui.tierButton({ class: props.b24ui?.tierButton })">
            <slot :name="(`${tier.id}-button` as keyof PricingTableSlots<T>)" :tier="tier">
              <slot name="tier-button" :tier="(tier as T)">
                <B24Button v-if="tier.button" block size="lg" color="air-primary" v-bind="tier.button" />
              </slot>
            </slot>
          </div>
        </slot>
      </slot>
    </div>
  </DefineTierTemplate>

  <DefineFeatureTemplate v-slot="{ feature, tier }">
    <template v-if="feature.tiers?.[tier.id]">
      <Component :is="icons.success" v-if="typeof feature.tiers[tier.id] === 'boolean'" data-slot="tierFeatureIcon" :class="b24ui.tierFeatureIcon({ class: props.b24ui?.tierFeatureIcon, active: true })" />
      <template v-else>
        {{ feature.tiers[tier.id] }}
      </template>
    </template>

    <Component :is="icons.minus" v-else data-slot="tierFeatureIcon" :class="b24ui.tierFeatureIcon({ class: props.b24ui?.tierFeatureIcon })" />
  </DefineFeatureTemplate>

  <Primitive :as="props.as" data-slot="root" v-bind="$attrs" :class="b24ui.root({ class: [props.b24ui?.root, props.class] })">
    <table data-slot="table" :class="b24ui.table({ class: props.b24ui?.table })">
      <caption v-if="props.caption || !!slots.caption" data-slot="caption" :class="b24ui.caption({ class: [props.b24ui?.caption] })">
        <slot name="caption">
          {{ props.caption || t('pricingTable.caption') }}
        </slot>
      </caption>

      <thead data-slot="thead" :class="b24ui.thead({ class: props.b24ui?.thead })">
        <tr data-slot="tr" :class="b24ui.tr({ class: props.b24ui?.tr })">
          <td />

          <th
            v-for="(tier, index) in props.tiers"
            :key="index"
            scope="col"
            data-slot="tier"
            :class="b24ui.tier({ class: props.b24ui?.tier, highlight: tier.highlight })"
          >
            <ReuseTierTemplate :tier="tier" />
          </th>
        </tr>
      </thead>

      <tbody data-slot="tbody" :class="b24ui.tbody({ class: props.b24ui?.tbody })">
        <template v-for="(section, sectionIndex) in props.sections" :key="sectionIndex">
          <tr data-slot="tr" :class="b24ui.tr({ class: props.b24ui?.tr, section: sectionIndex > 0 })">
            <th scope="row" data-slot="th" :class="b24ui.th({ class: props.b24ui?.th })">
              <div v-if="section.title || !!slots['section-title'] || !!slots[(`section-${formatSlotName(section)}-title` as keyof PricingTableSlots<T>)]" data-slot="sectionTitle" :class="b24ui.sectionTitle({ class: props.b24ui?.sectionTitle })">
                <slot :name="(`section-${formatSlotName(section)}-title` as keyof PricingTableSlots<T>)" :section="section">
                  <slot name="section-title" :section="section">
                    {{ section.title }}
                  </slot>
                </slot>
              </div>
            </th>

            <td
              v-for="(tier, index) in props.tiers"
              :key="`${sectionIndex}-tier-${index}`"
              data-slot="td"
              :class="b24ui.td({ class: props.b24ui?.td, highlight: tier.highlight })"
            />
          </tr>

          <tr v-for="(feature, featureIndex) in section.features" :key="`${sectionIndex}-feature-${featureIndex}`">
            <th scope="row" data-slot="th" :class="b24ui.th({ class: props.b24ui?.th })">
              <div data-slot="featureTitle" :class="b24ui.featureTitle({ class: props.b24ui?.featureTitle })">
                <slot :name="(`feature-${formatSlotName(feature)}-title` as keyof PricingTableSlots<T>)" :feature="feature" :section="section">
                  <slot name="feature-title" :feature="feature" :section="section">
                    {{ feature.title }}
                  </slot>
                </slot>
              </div>
            </th>

            <td
              v-for="(tier, index) in props.tiers"
              :key="`${sectionIndex}-feature-${featureIndex}-tier-${index}`"
              data-slot="td"
              :class="b24ui.td({ class: props.b24ui?.td, highlight: tier.highlight })"
            >
              <div data-slot="featureValue" :class="b24ui.featureValue({ class: props.b24ui?.featureValue })">
                <slot :name="(`feature-${formatSlotName(feature)}-value` as keyof PricingTableSlots<T>)" :feature="feature" :tier="(tier as T)" :section="section">
                  <slot name="feature-value" :feature="feature" :tier="(tier as T)" :section="section">
                    <ReuseFeatureTemplate :tier="tier" :feature="feature" />
                  </slot>
                </slot>
              </div>
            </td>
          </tr>
        </template>
      </tbody>
    </table>

    <ul data-slot="list" :class="b24ui.list({ class: props.b24ui?.list })">
      <li v-for="(tier, index) in props.tiers" :key="index" data-slot="item" :class="b24ui.item({ class: props.b24ui?.item, highlight: tier.highlight })">
        <ReuseTierTemplate :tier="tier" />

        <div v-for="(section, sectionIndex) in props.sections" :key="`section-${sectionIndex}`" data-slot="section" :class="b24ui.section({ class: props.b24ui?.section })">
          <div v-if="section.title" data-slot="sectionTitle" :class="b24ui.sectionTitle({ class: props.b24ui?.sectionTitle })">
            <slot :name="(`section-${formatSlotName(section)}-title` as keyof PricingTableSlots<T>)" :section="section">
              <slot name="section-title" :section="section">
                {{ section.title }}
              </slot>
            </slot>
          </div>

          <div v-for="(feature, featureIndex) in section.features" :key="`section-${sectionIndex}-feature-${featureIndex}`" data-slot="feature" :class="b24ui.feature({ class: props.b24ui?.feature })">
            <div data-slot="featureTitle" :class="b24ui.featureTitle({ class: props.b24ui?.featureTitle })">
              <slot :name="(`feature-${formatSlotName(feature)}-title` as keyof PricingTableSlots<T>)" :feature="feature" :section="section">
                <slot name="feature-title" :feature="feature" :section="section">
                  {{ feature.title }}
                </slot>
              </slot>
            </div>

            <div data-slot="featureValue" :class="b24ui.featureValue({ class: props.b24ui?.featureValue })">
              <slot :name="(`feature-${formatSlotName(feature)}-value` as keyof PricingTableSlots<T>)" :feature="feature" :tier="(tier as T)" :section="section">
                <slot name="feature-value" :feature="feature" :tier="(tier as T)" :section="section">
                  <ReuseFeatureTemplate :tier="tier" :feature="feature" />
                </slot>
              </slot>
            </div>
          </div>
        </div>
      </li>
    </ul>
  </Primitive>
</template>
