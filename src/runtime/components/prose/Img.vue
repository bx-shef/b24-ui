<script lang="ts">
import type { AppConfig } from '@nuxt/schema'
import type { ComponentConfig } from '../../types/tv'
import theme from '#build/b24ui/prose/img'

type ProseImg = ComponentConfig<typeof theme, AppConfig, 'img', 'b24ui.prose'>

export interface ProseImgProps {
  src: string
  alt: string
  width?: string | number
  height?: string | number
  /**
   * Zoom image on click
   * @defaultValue true
   */
  zoom?: boolean
  class?: any
  b24ui?: ProseImg['slots']
}
</script>

<script setup lang="ts">
import { ref, computed, nextTick, onBeforeUnmount, useAttrs, useId } from 'vue'
import { DialogRoot, DialogPortal, DialogTrigger } from 'reka-ui'
import { useEventListener, createReusableTemplate } from '@vueuse/core'
import { useRuntimeConfig } from '#imports'
import ImageComponent, { useImage } from '#build/b24ui-image-component'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../../composables/useComponentProps'
import { omitObjectAttrs, resolveBaseURL } from '../../utils'
import { tv } from '../../utils/tv'

defineOptions({ inheritAttrs: false })

const _props = withDefaults(defineProps<ProseImgProps>(), {
  zoom: true
})

const props = useComponentProps('prose.img', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as ProseImg['AppConfig']

const [DefineImageTemplate, ReuseImageTemplate] = createReusableTemplate()
const [DefineZoomedImageTemplate, ReuseZoomedImageTemplate] = createReusableTemplate()

const open = ref(false)

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.prose?.img)({
  zoom: props.zoom,
  open: open.value,
  width: !!props.width
}))

const attrs = useAttrs()
const image = useImage?.()

const refinedSrc = computed(() => {
  const provider = (attrs.provider as string | undefined) || image?.options.provider
  return provider === 'ipx' || provider === 'ipxStatic' ? props.src : resolveBaseURL(props.src, useRuntimeConfig().app.baseURL)
})

// The name is only set while the zoom transition runs, so the image doesn't take part in page view transitions
const transitionName = `b24-prose-img-${useId().replace(/[^\w-]/g, '')}`
const transitioning = ref(false)

const transitionStyle = computed(() => transitioning.value ? { viewTransitionName: transitionName, viewTransitionClass: 'b24-prose-img' } : undefined)

// A request made while the zoom runs is applied once it ends, another transition would clear the name under it
let pending: boolean | undefined
let disposed = false

onBeforeUnmount(() => {
  disposed = true
  pending = undefined
})

async function setOpen(value: boolean) {
  if (disposed) return
  if (transitioning.value) {
    pending = value
    return
  }

  if (value === open.value) {
    return
  }

  if (!document.startViewTransition || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    open.value = value
    return
  }

  const reset = () => {
    if (disposed) return
    transitioning.value = false

    if (pending !== undefined) {
      const next = pending
      pending = undefined
      setOpen(next)
    }
  }

  transitioning.value = true
  await nextTick()

  if (disposed) return
  document.startViewTransition(async () => {
    if (disposed) return
    open.value = value
    await nextTick()
  }).finished.then(reset, reset)
}

if (props.zoom) {
  useEventListener(window, 'scroll', () => {
    setOpen(false)
  }, { passive: true })

  useEventListener(window, 'keydown', (e: KeyboardEvent) => {
    if (e.key === 'Escape' && (open.value || transitioning.value)) {
      setOpen(false)
    }
  })
}
</script>

<template>
  <DefineImageTemplate>
    <component
      :is="ImageComponent"
      :src="refinedSrc"
      :alt="props.alt"
      :width="props.width"
      :height="props.height"
      v-bind="omitObjectAttrs($attrs)"
      :style="open ? undefined : transitionStyle"
      data-slot="base"
      :class="b24ui.base({ class: [props.b24ui?.base, props.class] })"
    />
  </DefineImageTemplate>

  <DefineZoomedImageTemplate>
    <component
      :is="ImageComponent"
      :src="refinedSrc"
      :alt="props.alt"
      v-bind="omitObjectAttrs($attrs)"
      :style="transitionStyle"
      data-slot="zoomedImage"
      :class="b24ui.zoomedImage({ class: [props.b24ui?.zoomedImage] })"
    />
  </DefineZoomedImageTemplate>

  <DialogRoot v-if="props.zoom" v-slot="{ close }" :open="open" :modal="false" @update:open="setOpen">
    <DialogTrigger as-child>
      <ReuseImageTemplate />
    </DialogTrigger>

    <DialogPortal>
      <template v-if="open">
        <div data-slot="overlay" :class="b24ui.overlay({ class: [props.b24ui?.overlay] })" />

        <div data-slot="content" :class="b24ui.content({ class: [props.b24ui?.content] })" @click="close">
          <ReuseZoomedImageTemplate />
        </div>
      </template>
    </DialogPortal>
  </DialogRoot>

  <ReuseImageTemplate v-else />
</template>
