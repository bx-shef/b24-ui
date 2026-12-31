<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/pricing-plan'
import type { BadgeProps } from './Badge.vue'
import type { ButtonProps } from './Button.vue'
import type { IconProp } from '../types/icons'
import type { ComponentConfig } from '../types/tv'

type PricingPlan = ComponentConfig<typeof theme, AppConfig, 'pricingPlan'>

type PricingPlanFeature = {
  title: string
  /**
   * @defaultValue icons.success
   * @IconComponent
   */
  icon?: IconProp
}

export interface PricingPlanProps {
  /**
   * The element or component this component should render as.
   * @defaultValue 'div'
   */
  as?: any | { root?: any, title?: any }
  title?: string
  description?: string
  /**
   * Display a badge next to the title.
   * Can be a string or an object.
   * `{ color: 'air-secondary' }`{lang="ts-type"}
   */
  badge?: string | BadgeProps
  /**
   * The unit price period that appears next to the price.
   * Typically used to show the recurring interval.
   * @example "/мес.", "/год", "/место/мес."
   */
  billingCycle?: string
  /**
   * Additional billing context that appears above the billing cycle.
   * Typically used to show the actual billing frequency.
   * @example "при оплате за год", "при оплате помесячно"
   */
  billingPeriod?: string
  /**
   * The current price of the plan.
   * When used with `discount`, this becomes the original price.
   * @example "99 BYN", "Бесплатно"
   */
  price?: string
  /**
   * The discounted price of the plan.
   * When provided, the `price` prop will be displayed as strikethrough.
   * @example "79 BYN"
   */
  discount?: string
  /**
   * Display a list of features under the price.
   * Can be an array of strings or an array of objects.
   */
  features?: string[] | PricingPlanFeature[]
  /**
   * Display a buy button at the bottom.
   * `{ size: 'lg', block: true, color: 'air-primary' }`{lang="ts-type"}
   * Use the `onClick` field to add a click handler.
   */
  button?: ButtonProps
  /**
   * Display a tagline highlighting the pricing value proposition.
   * @example 'Платите один раз — пользуетесь всегда'
   */
  tagline?: string
  /**
   * Display terms at the bottom.
   * @example '14 дней бесплатно'
   */
  terms?: string
  /**
   * The orientation of the pricing plan.
   * @defaultValue 'vertical'
   */
  orientation?: PricingPlan['variants']['orientation']
  /**
   * @defaultValue 'outline'
   */
  variant?: PricingPlan['variants']['variant']
  /** Display a ring around the pricing plan to highlight it. */
  highlight?: boolean
  /** Enlarge the plan to make it more prominent. */
  scale?: boolean
  class?: any
  b24ui?: PricingPlan['slots']
}

export interface PricingPlanSlots {
  badge?(props: { b24ui: PricingPlan['b24ui'] }): VNode[]
  title?(props?: {}): VNode[]
  description?(props?: {}): VNode[]
  price?(props?: {}): VNode[]
  discount?(props?: {}): VNode[]
  billing?(props: { b24ui: PricingPlan['b24ui'] }): VNode[]
  features?(props?: {}): VNode[]
  button?(props: { b24ui: PricingPlan['b24ui'] }): VNode[]
  header?(props?: {}): VNode[]
  body?(props?: {}): VNode[]
  footer?(props?: {}): VNode[]
  tagline?(props?: {}): VNode[]
  terms?(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { Primitive } from 'reka-ui'
import { createReusableTemplate } from '@vueuse/core'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { resolveAs, safeIcon } from '../utils'
import { tv } from '../utils/tv'
import { useThemeIcons } from '../composables/useThemeIcons'
import B24Badge from './Badge.vue'
import B24Button from './Button.vue'

const icons = useThemeIcons()

defineOptions({ inheritAttrs: false })

const _props = withDefaults(defineProps<PricingPlanProps>(), {
  orientation: 'vertical'
})
const slots = defineSlots<PricingPlanSlots>()

const props = useComponentProps('pricingPlan', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as PricingPlan['AppConfig']

const [DefinePriceTemplate, ReusePriceTemplate] = createReusableTemplate()

// eslint-disable-next-line vue/no-dupe-keys
const as = computed(() => resolveAs(props.as, { root: 'div', title: 'div' }))

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.pricingPlan)({
  orientation: props.orientation,
  variant: props.variant,
  highlight: props.highlight,
  scale: props.scale
}))

// eslint-disable-next-line vue/no-dupe-keys
const features = computed(() => props.features?.map(feature => typeof feature === 'string' ? { title: feature } : feature))
</script>

<template>
  <DefinePriceTemplate>
    <div v-if="props.discount || props.price || !!slots.discount || !!slots.price || props.billingCycle || props.billingPeriod || !!slots.billing" data-slot="priceWrapper" :class="b24ui.priceWrapper({ class: props.b24ui?.priceWrapper })">
      <div v-if="(props.discount && props.price) || !!slots.discount" data-slot="discount" :class="b24ui.discount({ class: props.b24ui?.discount })">
        <slot name="discount">
          {{ props.price }}
        </slot>
      </div>

      <div v-if="(props.discount || props.price) || !!slots.price" data-slot="price" :class="b24ui.price({ class: props.b24ui?.price })">
        <slot name="price">
          {{ props.discount || props.price }}
        </slot>
      </div>

      <div v-if="props.billingCycle || props.billingPeriod || !!slots.billing" data-slot="billing" :class="b24ui.billing({ class: props.b24ui?.billing })">
        <slot name="billing" :b24ui="b24ui">
          <span data-slot="billingPeriod" :class="b24ui.billingPeriod({ class: props.b24ui?.billingPeriod })">
            {{ props.billingPeriod || '&nbsp;' }}
          </span>

          <span v-if="props.billingCycle" data-slot="billingCycle" :class="b24ui.billingCycle({ class: props.b24ui?.billingCycle })">
            {{ props.billingCycle }}
          </span>
        </slot>
      </div>
    </div>
  </DefinePriceTemplate>

  <Primitive :as="as.root" data-slot="root" v-bind="$attrs" :data-orientation="props.orientation" :class="b24ui.root({ class: [props.b24ui?.root, props.class] })">
    <div v-if="!!slots.header && props.orientation === 'vertical'" data-slot="header" :class="b24ui.header({ class: props.b24ui?.header })">
      <slot name="header" />
    </div>

    <div data-slot="body" :class="b24ui.body({ class: props.b24ui?.body })">
      <slot name="body">
        <div data-slot="titleWrapper" :class="b24ui.titleWrapper({ class: props.b24ui?.titleWrapper })">
          <Primitive v-if="props.title || !!slots.title" :as="as.title" data-slot="title" :class="b24ui.title({ class: props.b24ui?.title })">
            <slot name="title">
              {{ props.title }}
            </slot>
          </Primitive>

          <slot name="badge" :b24ui="b24ui">
            <B24Badge
              v-if="props.badge"
              color="air-secondary"
              v-bind="typeof props.badge === 'string' ? { label: props.badge } : props.badge"
              data-slot="badge"
              :class="b24ui.badge({ class: props.b24ui?.badge })"
            />
          </slot>
        </div>

        <div v-if="props.description || !!slots.description" data-slot="description" :class="b24ui.description({ class: props.b24ui?.description })">
          <slot name="description">
            {{ props.description }}
          </slot>
        </div>

        <ReusePriceTemplate v-if="props.orientation === 'vertical'" />

        <ul v-if="features?.length || !!slots.features" data-slot="features" :class="b24ui.features({ class: props.b24ui?.features })">
          <slot name="features">
            <li v-for="(feature, index) in features" :key="index" data-slot="feature" :class="b24ui.feature({ class: props.b24ui?.feature })">
              <Component :is="safeIcon(feature.icon) || icons.success" data-slot="featureIcon" :class="b24ui.featureIcon({ class: props.b24ui?.featureIcon })" />

              <span data-slot="featureTitle" :class="b24ui.featureTitle({ class: props.b24ui?.featureTitle })">{{ feature.title }}</span>
            </li>
          </slot>
        </ul>
      </slot>
    </div>

    <div v-if="(props.terms || !!slots.terms) || (props.button || !!slots.button) || props.orientation === 'horizontal' || (props.tagline || !!slots.tagline) || !!slots.footer" data-slot="footer" :class="b24ui.footer({ class: props.b24ui?.footer })">
      <slot name="footer">
        <div v-if="props.tagline || !!slots.tagline" data-slot="tagline" :class="b24ui.tagline({ class: props.b24ui?.tagline })">
          <slot name="tagline">
            {{ props.tagline }}
          </slot>
        </div>

        <ReusePriceTemplate v-if="props.orientation === 'horizontal'" />

        <slot name="button" :b24ui="b24ui">
          <B24Button v-if="props.button" v-bind="{ block: true, size: 'lg', color: 'air-primary', ...props.button }" data-slot="button" :class="b24ui.button({ class: props.b24ui?.button })" @click="props.button?.onClick" />
        </slot>

        <div v-if="props.terms || !!slots.terms" data-slot="terms" :class="b24ui.terms({ class: props.b24ui?.terms })">
          <slot name="terms">
            {{ props.terms }}
          </slot>
        </div>
      </slot>
    </div>
  </Primitive>
</template>
