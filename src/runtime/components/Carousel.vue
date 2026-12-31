<!-- eslint-disable vue/block-tag-newline -->
<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { EmblaCarouselType, EmblaOptionsType, EmblaPluginType } from 'embla-carousel'
import type { AutoplayOptionsType } from 'embla-carousel-autoplay'
import type { AutoScrollOptionsType } from 'embla-carousel-auto-scroll'
import type { AutoHeightOptionsType } from 'embla-carousel-auto-height'
import type { ClassNamesOptionsType } from 'embla-carousel-class-names'
import type { FadeOptionsType } from 'embla-carousel-fade'
import type { WheelGesturesPluginOptions } from 'embla-carousel-wheel-gestures'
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

export interface CarouselProps<T extends CarouselItem = CarouselItem> extends Omit<EmblaOptionsType, 'axis' | 'container' | 'slides' | 'direction'> {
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
   * @IconComponent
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
   * @IconComponent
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
  /**
   * Enable Autoplay plugin
   * @see https://www.embla-carousel.com/docs/v8/plugins/autoplay
   */
  autoplay?: boolean | AutoplayOptionsType
  /**
   * Enable Auto Scroll plugin
   * @see https://www.embla-carousel.com/docs/v8/plugins/auto-scroll
   */
  autoScroll?: boolean | AutoScrollOptionsType
  /**
   * Enable Auto Height plugin
   * @see https://www.embla-carousel.com/docs/v8/plugins/auto-height
   */
  autoHeight?: boolean | AutoHeightOptionsType
  /**
   * Enable Class Names plugin
   * @see https://www.embla-carousel.com/docs/v8/plugins/class-names
   */
  classNames?: boolean | ClassNamesOptionsType
  /**
   * Enable Fade plugin
   * @see https://www.embla-carousel.com/docs/v8/plugins/fade
   */
  fade?: boolean | FadeOptionsType
  /**
   * Enable Wheel Gestures plugin
   * @see https://www.embla-carousel.com/docs/v8/plugins/wheel-gestures
   */
  wheelGestures?: boolean | WheelGesturesPluginOptions
  class?: any
  b24ui?: Carousel['slots']
}

export type CarouselSlots<T extends CarouselItem = CarouselItem> = {
  default?(props: { item: T, index: number }): VNode[]
}

export interface CarouselEmits {
  /**
   * Emitted when the selected slide changes
   * @param selectedIndex The index of the selected slide
   */
  select: [selectedIndex: number]
}
</script>

<script setup lang="ts" generic="T extends CarouselItem">
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import useEmblaCarousel from 'embla-carousel-vue'
import { Primitive } from 'reka-ui'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { useForwardProps } from '../composables/useForwardProps'
import { useLocale } from '../composables/useLocale'
import { tv } from '../utils/tv'
import { useThemeIcons } from '../composables/useThemeIcons'
import B24Button from './Button.vue'

const icons = useThemeIcons()

const _props = withDefaults(defineProps<CarouselProps<T>>(), {
  orientation: 'horizontal',
  arrows: false,
  dots: false,
  // Embla Options
  active: true,
  align: 'center',
  breakpoints: () => ({}),
  containScroll: 'trimSnaps',
  dragFree: false,
  dragThreshold: 10,
  duration: 25,
  inViewThreshold: 0,
  loop: false,
  skipSnaps: false,
  slidesToScroll: 1,
  startIndex: 0,
  watchDrag: true,
  watchResize: true,
  watchSlides: true,
  watchFocus: true,
  // Embla Plugins
  autoplay: false,
  autoScroll: false,
  autoHeight: false,
  classNames: false,
  fade: false,
  wheelGestures: false
})
defineSlots<CarouselSlots<T>>()
const emits = defineEmits<CarouselEmits>()

const props = useComponentProps<CarouselProps<T>>('carousel', _props, theme)

const { dir, t } = useLocale()
const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as Carousel['AppConfig']

const rootProps = useForwardProps(props, ['active', 'align', 'breakpoints', 'containScroll', 'dragFree', 'dragThreshold', 'duration', 'inViewThreshold', 'loop', 'skipSnaps', 'slidesToScroll', 'startIndex', 'watchDrag', 'watchResize', 'watchSlides', 'watchFocus'])

// eslint-disable-next-line vue/no-dupe-keys
const prevIcon = computed(() => props.prevIcon || (dir.value === 'rtl' ? icons.arrowRight : icons.arrowLeft))
// eslint-disable-next-line vue/no-dupe-keys
const nextIcon = computed(() => props.nextIcon || (dir.value === 'rtl' ? icons.arrowLeft : icons.arrowRight))

const stopAutoplayOnInteraction = computed(() => {
  if (typeof props.autoplay === 'boolean') {
    return true
  }

  return props.autoplay?.stopOnInteraction ?? true
})

const stopAutoScrollOnInteraction = computed(() => {
  if (typeof props.autoScroll === 'boolean') {
    return true
  }

  return props.autoScroll?.stopOnInteraction ?? true
})

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.carousel)({
  orientation: props.orientation
}))

const options = computed<EmblaOptionsType>(() => ({
  ...(props.fade ? { align: 'center', containScroll: false } : {}),
  ...rootProps.value,
  axis: props.orientation === 'horizontal' ? 'x' : 'y',
  direction: dir.value === 'rtl' ? 'rtl' : 'ltr'
}))

const plugins = ref<EmblaPluginType[]>([])

async function loadPlugins() {
  const emblaPlugins: EmblaPluginType[] = []

  if (props.autoplay) {
    const AutoplayPlugin = await import('embla-carousel-autoplay').then(r => r.default)
    emblaPlugins.push(AutoplayPlugin(typeof props.autoplay === 'boolean' ? {} : props.autoplay))
  }

  if (props.autoScroll) {
    const AutoScrollPlugin = await import('embla-carousel-auto-scroll').then(r => r.default)
    emblaPlugins.push(AutoScrollPlugin(typeof props.autoScroll === 'boolean' ? {} : props.autoScroll))
  }

  if (props.autoHeight) {
    const AutoHeightPlugin = await import('embla-carousel-auto-height').then(r => r.default)
    emblaPlugins.push(AutoHeightPlugin(typeof props.autoHeight === 'boolean' ? {} : props.autoHeight))
  }

  if (props.classNames) {
    const ClassNamesPlugin = await import('embla-carousel-class-names').then(r => r.default)
    emblaPlugins.push(ClassNamesPlugin(typeof props.classNames === 'boolean' ? {} : props.classNames))
  }

  if (props.fade) {
    const FadePlugin = await import('embla-carousel-fade').then(r => r.default)
    emblaPlugins.push(FadePlugin(typeof props.fade === 'boolean' ? {} : props.fade))
  }

  if (props.wheelGestures) {
    const { WheelGesturesPlugin } = await import('embla-carousel-wheel-gestures')
    emblaPlugins.push(WheelGesturesPlugin(typeof props.wheelGestures === 'boolean' ? {} : props.wheelGestures))
  }

  plugins.value = emblaPlugins
}

// Rebuild the plugins array whenever a plugin prop changes. `useEmblaCarousel`
// watches the `plugins` ref and reinitializes through its own `arePluginsEqual`
// guard, so we must not reinitialize here: plugin props passed as inline objects
// (e.g. `:autoplay="{ delay: 5000 }"`) get a new reference on every parent render,
// which would otherwise reinitialize the carousel and reset it to the first slide.
watch(() => [props.autoplay, props.autoScroll, props.autoHeight, props.classNames, props.fade, props.wheelGestures], loadPlugins, { immediate: true })

const [emblaRef, emblaApi] = useEmblaCarousel(options, plugins)

watch(options, () => {
  emblaApi.value?.reInit(options.value, plugins.value)
}, { flush: 'post' })

function stopOnInteraction() {
  if (stopAutoplayOnInteraction.value) {
    emblaApi.value?.plugins().autoplay?.stop()
  }

  if (stopAutoScrollOnInteraction.value) {
    emblaApi.value?.plugins().autoScroll?.stop()
  }
}

function scrollPrev() {
  emblaApi.value?.scrollPrev()
  stopOnInteraction()
}

function scrollNext() {
  emblaApi.value?.scrollNext()
  stopOnInteraction()
}

function scrollTo(index: number) {
  emblaApi.value?.scrollTo(index)
}

function onKeyDown(event: KeyboardEvent) {
  let prevKey
  let nextKey
  if (props.orientation === 'horizontal') {
    prevKey = dir.value === 'ltr' ? 'ArrowLeft' : 'ArrowRight'
    nextKey = dir.value === 'ltr' ? 'ArrowRight' : 'ArrowLeft'
  } else {
    prevKey = 'ArrowUp'
    nextKey = 'ArrowDown'
  }

  if (event.key === prevKey) {
    event.preventDefault()
    scrollPrev()

    return
  }

  if (event.key === nextKey) {
    event.preventDefault()
    scrollNext()
  }
}

const canScrollNext = ref(false)
const canScrollPrev = ref(false)
const selectedIndex = ref<number>(0)
const scrollSnaps = ref<number[]>()

// Embla only knows the scroll snaps once mounted. When every slide fills the viewport there is
// one snap per slide, so the dots can be rendered on the server and replaced on `init`. Any other
// basis or flex sizing on a slide can change the snap count, so those dots wait for embla.
const initialSnapCount = computed(() => {
  if (!props.dots || !props.items?.length || !props.active || props.slidesToScroll !== 1 || Object.keys(props.breakpoints ?? {}).length) {
    return 0
  }

  const fillsViewport = props.items.every((item) => {
    const classes = b24ui.value.item({ class: [props.b24ui?.item, isCarouselItem(item) && item.b24ui?.item, isCarouselItem(item) && item.class] }).split(' ')

    return classes.includes('basis-full') && !classes.some(c => c !== 'basis-full' && /(?:^|[:!])(?:basis-|flex-(?:\d|auto|initial|none|\[))/.test(c))
  })

  return fillsViewport ? props.items.length : 0
})

const dotCount = computed(() => scrollSnaps.value?.length ?? initialSnapCount.value)

function onInit(api: EmblaCarouselType) {
  scrollSnaps.value = api?.scrollSnapList() || []
}

function onSelect(api: EmblaCarouselType) {
  canScrollNext.value = api?.canScrollNext() || false
  canScrollPrev.value = api?.canScrollPrev() || false
  selectedIndex.value = api?.selectedScrollSnap() || 0

  emits('select', selectedIndex.value)
}

function isCarouselItem(item: CarouselItem): item is Exclude<CarouselItem, CarouselValue> {
  return typeof item === 'object' && item !== null
}

onMounted(() => {
  if (!emblaApi.value) {
    return
  }

  emblaApi.value.on('init', onInit)
  emblaApi.value.on('init', onSelect)
  emblaApi.value.on('reInit', onInit)
  emblaApi.value.on('reInit', onSelect)
  emblaApi.value.on('select', onSelect)
})

onBeforeUnmount(() => {
  if (!emblaApi.value) {
    return
  }

  emblaApi.value.off('init', onInit)
  emblaApi.value.off('init', onSelect)
  emblaApi.value.off('reInit', onInit)
  emblaApi.value.off('reInit', onSelect)
  emblaApi.value.off('select', onSelect)
})

defineExpose({
  emblaRef,
  emblaApi
})
</script>

<template>
  <Primitive
    :as="props.as"
    role="region"
    :aria-roledescription="t('carousel.roledescription')"
    :data-orientation="props.orientation"
    tabindex="0"
    data-slot="root"
    :class="b24ui.root({ class: [props.b24ui?.root, props.class] })"
    @keydown="onKeyDown"
  >
    <div ref="emblaRef" data-slot="viewport" :class="b24ui.viewport({ class: props.b24ui?.viewport })">
      <div data-slot="container" :class="b24ui.container({ class: props.b24ui?.container })">
        <div
          v-for="(item, index) in props.items"
          :key="index"
          v-bind="props.dots ? { role: 'tabpanel' } : { 'role': 'group', 'aria-roledescription': t('carousel.slide') }"
          data-slot="item"
          :class="b24ui.item({ class: [props.b24ui?.item, isCarouselItem(item) && item.b24ui?.item, isCarouselItem(item) && item.class] })"
        >
          <slot :item="item" :index="index" />
        </div>
      </div>
    </div>

    <div v-if="props.arrows || props.dots" data-slot="controls" :class="b24ui.controls({ class: props.b24ui?.controls })">
      <div v-if="props.arrows" data-slot="arrows" :class="b24ui.arrows({ class: props.b24ui?.arrows })">
        <B24Button
          :disabled="!canScrollPrev"
          :icon="prevIcon"
          color="air-secondary-no-accent"
          :aria-label="t('carousel.prev')"
          v-bind="typeof props.prev === 'object' ? props.prev : undefined"
          data-slot="prev"
          :class="b24ui.prev({ class: props.b24ui?.prev })"
          @click="scrollPrev"
        />
        <B24Button
          :disabled="!canScrollNext"
          :icon="nextIcon"
          color="air-secondary-no-accent"
          :aria-label="t('carousel.next')"
          v-bind="typeof props.next === 'object' ? props.next : undefined"
          data-slot="next"
          :class="b24ui.next({ class: props.b24ui?.next })"
          @click="scrollNext"
        />
      </div>

      <div v-if="props.dots" role="tablist" :aria-label="t('carousel.dots')" data-slot="dots" :class="b24ui.dots({ class: props.b24ui?.dots })">
        <template v-for="(_, index) in dotCount" :key="index">
          <button
            type="button"
            role="tab"
            :aria-label="t('carousel.goto', { slide: index + 1 })"
            :aria-selected="selectedIndex === index"
            data-slot="dot"
            :class="b24ui.dot({ class: props.b24ui?.dot, active: selectedIndex === index })"
            :data-state="selectedIndex === index ? 'active' : undefined"
            @click="scrollTo(index)"
          />
        </template>
      </div>
    </div>
  </Primitive>
</template>
