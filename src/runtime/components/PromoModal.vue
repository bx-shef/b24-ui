<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/promo-modal'
import type { ComponentConfig } from '../types/tv'
import type { ModalProps } from './Modal.vue'

type PromoModal = ComponentConfig<typeof theme, AppConfig, 'promoModal'>

export interface PromoModalProps extends Pick<ModalProps, 'open' | 'defaultOpen' | 'portal' | 'dismissible'> {
  /** Accessible dialog name, also used by the default heading. */
  title: string
  subtitle?: string
  description?: string
  primaryLabel?: string
  secondaryLabel?: string
  class?: any
  b24ui?: PromoModal['slots']
}

export interface PromoModalEmits {
  'update:open': [open: boolean]
  'primary': []
  'secondary': []
  'after:leave': []
}

export interface PromoModalSlots {
  default?(props: { open: boolean }): VNode[]
  content?(props: { close: () => void, title: string, subtitle?: string, description?: string }): VNode[]
  actions?(props: { close: () => void }): VNode[]
  character?(props?: {}): VNode[]
  body?(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { useMounted } from '@vueuse/core'
import { useAppConfig } from '#imports'
import { useComponentProps } from '../composables/useComponentProps'
import { useForwardProps } from '../composables/useForwardProps'
import { tv } from '../utils/tv'
import { useDevice } from '../composables/useDevice'
import { petals } from '../assets/cornflower'
import B24Drawer from './Drawer.vue'
import B24Modal from './Modal.vue'
import B24Button from './Button.vue'

const _props = withDefaults(defineProps<PromoModalProps>(), {
  open: undefined,
  portal: true,
  dismissible: true
})
const emits = defineEmits<PromoModalEmits>()
const slots = defineSlots<PromoModalSlots>()
const props = useComponentProps('promoModal', _props)
const appConfig = useAppConfig() as PromoModal['AppConfig']
const { screen, isBitrixMobile } = useDevice()
// Hydrate the same trigger on the server and client before checking viewport width.
const gradientId = useId()
const mounted = useMounted()
const mobile = computed(() => isBitrixMobile.value || (mounted.value && screen.value.isMobile))
const Wrapper = computed(() => mobile.value ? B24Drawer : B24Modal)
const internalOpen = ref(props.defaultOpen ?? false)
const open = computed({
  get: () => props.open ?? internalOpen.value,
  set(value: boolean) {
    // Vaul echoes the initial open value when the drawer mounts.
    if (value === (props.open ?? internalOpen.value)) return
    internalOpen.value = value
    emits('update:open', value)
  }
})

function close() {
  open.value = false
}

const modalProps = useForwardProps(props, ['portal', 'dismissible', 'title', 'description', 'class'])

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv({ extend: theme, ...(appConfig.b24ui?.promoModal || {}) })({
  mobile: mobile.value
}))
</script>

<template>
  <component
    :is="Wrapper"
    v-model:open="open"
    close
    v-bind="modalProps"
    :b24ui="{
      content: b24ui.content({ class: props.b24ui?.content }),
      container: 'p-0 sm:p-0',
      header: 'absolute top-2 end-2 min-h-0 p-0 sm:px-0 z-1',
      wrapper: 'sr-only',
      close: b24ui.close({ class: props.b24ui?.close }),
      body: 'p-0 sm:px-0 sm:pb-0 max-sm:pb-0 sm:max-md:pb-0'
    }"
    @after:leave="emits('after:leave')"
  >
    <template v-if="slots.default" #default>
      <slot :open="open" />
    </template>

    <template #body>
      <div data-slot="root" :class="b24ui.root({ class: props.b24ui?.root })">
        <div aria-hidden="true" data-slot="character" :class="b24ui.character({ class: props.b24ui?.character })">
          <slot name="character">
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              width="240"
              height="216"
              data-slot="cornflower"
              :class="b24ui.cornflower({ class: props.b24ui?.cornflower })"
            >
              <defs>
                <linearGradient
                  :id="gradientId"
                  gradientUnits="userSpaceOnUse"
                  x1="1.55"
                  y1="1.3"
                  x2="22.45"
                  y2="21.7"
                >
                  <stop offset="0" stop-color="#6E5BFF" />
                  <stop offset=".5" stop-color="#3FA9FF" />
                  <stop offset="1" stop-color="#7CFFE4" />
                </linearGradient>
              </defs>
              <path
                v-for="(petal, index) in petals"
                :key="index"
                :d="petal"
                :fill="`url(#${gradientId})`"
                :style="{ animationDelay: `${index * 110}ms` }"
                :class="b24ui.petal({ class: props.b24ui?.petal })"
              />
            </svg>
          </slot>
        </div>
        <div data-slot="wrapper" :class="b24ui.wrapper({ class: props.b24ui?.wrapper })">
          <slot name="content" :close="close" :title="props.title" :subtitle="props.subtitle" :description="props.description">
            <h2 aria-hidden="true" data-slot="title" :class="b24ui.title({ class: props.b24ui?.title })">
              {{ props.title }}
            </h2>
            <p v-if="props.subtitle" data-slot="subtitle" :class="b24ui.subtitle({ class: props.b24ui?.subtitle })">
              {{ props.subtitle }}
            </p>
            <div v-if="props.description || slots.body" data-slot="body" :class="b24ui.body({ class: props.b24ui?.body })">
              <slot name="body">
                <p aria-hidden="true">{{ props.description }}</p>
              </slot>
            </div>
            <div v-if="slots.actions || props.primaryLabel || props.secondaryLabel" data-slot="actions" :class="b24ui.actions({ class: props.b24ui?.actions })">
              <slot name="actions" :close="close">
                <B24Button v-if="props.primaryLabel" :label="props.primaryLabel" color="air-primary" @click="emits('primary'); close()" />
                <B24Button v-if="props.secondaryLabel" :label="props.secondaryLabel" color="air-tertiary-no-accent" @click="emits('secondary'); close()" />
              </slot>
            </div>
          </slot>
        </div>
      </div>
    </template>
  </component>
</template>
