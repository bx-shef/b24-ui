<!-- eslint-disable vue/block-tag-newline -->
<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/carousel'
import type { ButtonProps } from './Button.vue'
import type { IconProp } from '../types/icons'
import type { LinkPropsKeys } from './Link.vue'
import type { AcceptableValue } from '../types/utils'
import type { ComponentConfig } from '../types/tv'

type Carousel = ComponentConfig<typeof theme, AppConfig, 'carousel'>

export type CarouselValue = AcceptableValue
export type CarouselItem = CarouselValue | {
  class?: any
  b24ui?: Partial<Pick<Carousel['slots'], 'item'>>
  [key: string]: any
}

export interface CarouselAutoplayOptions {
  /**
   * Time between two slides, in milliseconds.
   * @defaultValue 4000
   */
  delay?: number
  /**
   * Stop for good on the first press, drag, key or wheel gesture.
   * @defaultValue true
   */
  stopOnInteraction?: boolean
  /**
   * Stop on the last slide instead of going back to the first one. Ignored with `loop`.
   * @defaultValue false
   */
  stopOnLastSnap?: boolean
}

export interface CarouselAutoScrollOptions {
  /**
   * Scroll speed, in pixels per second.
   * @defaultValue 60
   */
  speed?: number
  /**
   * @defaultValue 'forward'
   */
  direction?: 'forward' | 'backward'
  /**
   * Stop for good on the first press, drag, key or wheel gesture.
   * @defaultValue true
   */
  stopOnInteraction?: boolean
}

export interface CarouselProps<T extends CarouselItem = CarouselItem> {
  /**
   * The element or component this component should render as.
   * @defaultValue 'div'
   */
  as?: any
  /**
   * Configure the prev button when arrows are enabled.
   * @defaultValue { color: 'air-secondary-no-accent' }
   */
  prev?: Omit<ButtonProps, LinkPropsKeys>
  /**
   * The icon displayed in the prev button.
   * @defaultValue icons.arrowLeft
   */
  prevIcon?: IconProp
  /**
   * Configure the next button when arrows are enabled.
   * @defaultValue { color: 'air-secondary-no-accent' }
   */
  next?: Omit<ButtonProps, LinkPropsKeys>
  /**
   * The icon displayed in the next button.
   * @defaultValue icons.arrowRight
   */
  nextIcon?: IconProp
  /**
   * Display prev and next buttons to scroll the carousel.
   * @defaultValue false
   */
  arrows?: boolean
  /**
   * Display dots to scroll to a specific slide.
   * @defaultValue false
   */
  dots?: boolean
  /**
   * The orientation of the carousel.
   * @defaultValue 'horizontal'
   */
  orientation?: Carousel['variants']['orientation']
  items?: T[]
  /** The controlled index of the current slide. Can be bound as `v-model`. */
  modelValue?: number
  /**
   * The index of the slide to show when initially rendered. Use when you do not need to control the current slide.
   * @defaultValue 0
   */
  defaultValue?: number
  /** When `true`, the last slide is followed by the first one, and the other way around. */
  loop?: boolean
  /**
   * Where a snap places its slides in the viewport.
   * @defaultValue 'center'
   */
  align?: 'start' | 'center' | 'end'
  /**
   * How many slides one step moves. `'auto'` moves as many as fit in the viewport.
   * @defaultValue 1
   */
  slidesToScroll?: number | 'auto'
  /**
   * How the snaps at the ends are handled. `'trimSnaps'` merges the snaps that would leave empty space, `'keepSnaps'` keeps one snap per group, `false` adds empty space so every snap can be aligned. Ignored with `loop`.
   * @defaultValue 'trimSnaps'
   */
  containScroll?: 'trimSnaps' | 'keepSnaps' | false
  /** When `true`, the carousel scrolls freely with momentum instead of resting on a slide. */
  dragFree?: boolean
  /** When `true`, a fast gesture can move past several slides. */
  skipSnaps?: boolean
  /**
   * When `false`, the carousel can't be dragged, swiped or scrolled. The arrows and dots still navigate.
   * @defaultValue true
   */
  draggable?: boolean
  /** When `true`, the slides are stacked and cross-fade instead of sliding. */
  fade?: boolean
  /** When `true`, the viewport takes the height of the slides in view. Horizontal only. */
  autoHeight?: boolean
  /** When `true`, the mouse wheel pages through the slides. */
  wheelGestures?: boolean
  /**
   * The fraction (0 to 1) of a slide that has to be visible for it to count as in view.
   * @defaultValue 0
   */
  inViewThreshold?: number
  /** Move to the next slide on an interval. Pauses on hover, stops when keyboard focus enters the carousel. */
  autoplay?: boolean | CarouselAutoplayOptions
  /** Scroll the carousel continuously. Pauses on hover, stops when keyboard focus enters the carousel. */
  autoScroll?: boolean | CarouselAutoScrollOptions
  /** The controlled rotation state of `autoplay` or `autoScroll`. Can be bound as `v-model:playing`. */
  playing?: boolean
  /**
   * The rotation state when initially rendered. Rotation stops on mount when the user prefers reduced motion.
   * @defaultValue true
   */
  defaultPlaying?: boolean
  class?: any
  b24ui?: Carousel['slots']
}

export type CarouselSlots<T extends CarouselItem = CarouselItem> = {
  default?(props: { item: T, index: number, active: boolean, inView: boolean }): VNode[]
  dot?(props: { index: number, active: boolean }): VNode[]
}

export interface CarouselEmits {
  'update:modelValue': [value: number]
  'update:playing': [value: boolean]
  /** Emitted once the slides rest on the current snap after a change. */
  'settle': [value: number]
}
</script>

<script setup lang="ts" generic="T extends CarouselItem">
import { computed, defineComponent, shallowRef, watch } from 'vue'
import { CarouselRoot, CarouselViewport, CarouselContent, CarouselItem as RCarouselItem, CarouselPrevious, CarouselNext, CarouselIndicator, CarouselIndicatorGroup, injectCarouselRootContext } from 'reka-ui'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { useForwardProps } from '../composables/useForwardProps'
import { useLocale } from '../composables/useLocale'
import { tv } from '../utils/tv'
import { useThemeIcons } from '../composables/useThemeIcons'
import B24Button from './Button.vue'

const _props = withDefaults(defineProps<CarouselProps<T>>(), {
  modelValue: undefined,
  defaultValue: 0,
  orientation: 'horizontal',
  arrows: false,
  dots: false,
  align: 'center',
  slidesToScroll: 1,
  containScroll: 'trimSnaps',
  draggable: true,
  inViewThreshold: 0,
  autoplay: false,
  autoScroll: false,
  playing: undefined,
  defaultPlaying: true
})
defineSlots<CarouselSlots<T>>()
const emits = defineEmits<CarouselEmits>()

const props = useComponentProps<CarouselProps<T>>('carousel', _props, theme)

const { dir, t } = useLocale()
const appConfig = useThemeConfig() as Carousel['AppConfig']
const componentTheme = useComponentTheme(() => theme)
const icons = useThemeIcons()

const forwarded = useForwardProps(props, ['as', 'orientation', 'loop', 'align', 'containScroll', 'dragFree', 'skipSnaps', 'draggable', 'fade', 'autoHeight', 'inViewThreshold', 'playing', 'defaultPlaying'], emits)

// Reka builds an array for a whole group before it can measure the viewport.
const rootProps = computed(() => {
  const count = props.items?.length || 1
  const step = props.slidesToScroll ?? 1
  const slidesToScroll = step === 'auto' ? step : Number.isFinite(step) ? Math.min(count, Math.max(1, Math.floor(step))) : 1
  const last = props.items?.length ? Math.ceil(count / (slidesToScroll === 'auto' ? 1 : slidesToScroll)) - 1 : Number.MAX_SAFE_INTEGER
  const clamp = (index: number) => Number.isFinite(index) ? Math.max(0, Math.min(last, Math.trunc(index))) : 0

  return {
    ...forwarded.value,
    autoplay: count > 1 && props.autoplay,
    autoScroll: count > 1 && props.autoScroll,
    slidesToScroll,
    defaultValue: clamp(props.defaultValue ?? 0),
    modelValue: props.modelValue === undefined ? undefined : clamp(props.modelValue)
  } as const
})

// Reka keeps the end arrows focusable with aria-disabled. Suppress user callbacks there too.
function arrowProps(button: CarouselProps['prev'], enabled: boolean) {
  if (!button || typeof button !== 'object') return
  return enabled ? button : { ...button, onClick: undefined }
}

// eslint-disable-next-line vue/no-dupe-keys
const prevIcon = computed(() => props.prevIcon || (dir.value === 'rtl' ? icons.arrowRight : icons.arrowLeft))
// eslint-disable-next-line vue/no-dupe-keys
const nextIcon = computed(() => props.nextIcon || (dir.value === 'rtl' ? icons.arrowLeft : icons.arrowRight))

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.carousel)({
  orientation: props.orientation,
  fade: props.fade
}))

function isCarouselItem(item: CarouselItem): item is Exclude<CarouselItem, CarouselValue> {
  return typeof item === 'object' && item !== null
}

// The root context only exists below `CarouselRoot`, so a child hands it up for the exposed API.
const rootContext = shallowRef<ReturnType<typeof injectCarouselRootContext>>()
const RootContext = defineComponent({
  setup() {
    const context = injectCarouselRootContext()
    rootContext.value = context

    // Reka checks reduced motion on mount. Rotation may become available later with async items.
    watch(context.rotationEnabled, (enabled) => {
      if (!enabled || !context.playing.value) return
      const root = context.rootElement.value
      if (context.reducedMotion.value || root?.contains(root.ownerDocument.activeElement)) {
        context.setPlaying(false)
      }
    })
    return () => null
  }
})

// Once the dots mount, Reka turns the items into tab panels labelled by their dot, so they drop their own label.
const tabPanels = computed(() => !!rootContext.value?.tabGroups.value.length)

defineExpose({
  /** The number of snaps, which is the number of dots. */
  snapCount: computed(() => rootContext.value?.snapCount.value ?? 0),
  /** Whether there is a snap before the current one. */
  canScrollPrev: computed(() => rootContext.value?.canScrollPrev.value ?? false),
  /** Whether there is a snap after the current one. */
  canScrollNext: computed(() => rootContext.value?.canScrollNext.value ?? false),
  /** Go to the previous snap. */
  scrollPrev: () => rootContext.value?.scrollPrev() ?? false,
  /** Go to the next snap. */
  scrollNext: () => rootContext.value?.scrollNext() ?? false,
  /** Go to the snap at `index`. */
  scrollTo: (index: number) => Number.isInteger(index) && index >= 0 && index < (rootContext.value?.snapCount.value ?? 0) && (rootContext.value?.changeModelValue(index) ?? false),
  /** Start `autoplay` or `autoScroll`. */
  play: () => rootContext.value?.setPlaying(true) ?? false,
  /** Stop `autoplay` or `autoScroll`. */
  stop: () => rootContext.value?.setPlaying(false) ?? false
})
</script>

<template>
  <CarouselRoot
    v-slot="{ modelValue: current, snapCount, canScrollPrev, canScrollNext }"
    v-bind="rootProps"
    :dir="dir"
    :wheel="props.wheelGestures"
    :item-count="props.items?.length"
    :aria-roledescription="t('carousel.roledescription')"
    data-slot="root"
    :class="b24ui.root({ class: [props.b24ui?.root, props.class] })"
  >
    <RootContext />

    <CarouselViewport data-slot="viewport" :class="b24ui.viewport({ class: props.b24ui?.viewport })">
      <CarouselContent data-slot="container" :class="b24ui.container({ class: props.b24ui?.container })">
        <RCarouselItem
          v-for="(item, index) in props.items"
          :key="index"
          v-slot="{ active, inView }"
          :aria-roledescription="tabPanels ? undefined : t('carousel.slide')"
          :aria-label="tabPanels ? undefined : t('carousel.slideLabel', { slide: index + 1, total: props.items!.length })"
          data-slot="item"
          :class="b24ui.item({ class: [props.b24ui?.item, isCarouselItem(item) && item.b24ui?.item, isCarouselItem(item) && item.class] })"
        >
          <slot :item="item" :index="index" :active="active" :in-view="inView" />
        </RCarouselItem>
      </CarouselContent>
    </CarouselViewport>

    <div v-if="props.arrows || props.dots" data-slot="controls" :class="b24ui.controls({ class: props.b24ui?.controls })">
      <div v-if="props.arrows" data-slot="arrows" :class="b24ui.arrows({ class: props.b24ui?.arrows })">
        <CarouselPrevious as-child>
          <B24Button
            :icon="prevIcon"
            color="air-secondary-no-accent"
            :aria-label="t('carousel.prev')"
            v-bind="arrowProps(props.prev, canScrollPrev)"
            data-slot="prev"
            :class="b24ui.prev({ class: props.b24ui?.prev })"
          />
        </CarouselPrevious>
        <CarouselNext as-child>
          <B24Button
            :icon="nextIcon"
            color="air-secondary-no-accent"
            :aria-label="t('carousel.next')"
            v-bind="arrowProps(props.next, canScrollNext)"
            data-slot="next"
            :class="b24ui.next({ class: props.b24ui?.next })"
          />
        </CarouselNext>
      </div>

      <CarouselIndicatorGroup v-if="props.dots" :aria-label="t('carousel.dots')" data-slot="dots" :class="b24ui.dots({ class: props.b24ui?.dots })">
        <CarouselIndicator
          v-for="index in snapCount"
          :key="index"
          :index="index - 1"
          :aria-label="t('carousel.slideLabel', { slide: index, total: snapCount })"
          :data-state="current === index - 1 ? 'active' : undefined"
          data-slot="dot"
          :class="b24ui.dot({ class: props.b24ui?.dot, active: current === index - 1 })"
        >
          <slot name="dot" :index="index - 1" :active="current === index - 1" />
        </CarouselIndicator>
      </CarouselIndicatorGroup>
    </div>
  </CarouselRoot>
</template>
