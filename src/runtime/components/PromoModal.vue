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
  /**
   * Motion of the decorative character.
   * @defaultValue 'wave'
   */
  animation?: PromoModal['variants']['animation']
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
import { computed, ref } from 'vue'
import { useMounted } from '@vueuse/core'
import { useAppConfig } from '#imports'
import { useComponentProps } from '../composables/useComponentProps'
import { useForwardProps } from '../composables/useForwardProps'
import { tv } from '../utils/tv'
import { useDevice } from '../composables/useDevice'
import B24Drawer from './Drawer.vue'
import B24Modal from './Modal.vue'
import B24Button from './Button.vue'

const _props = withDefaults(defineProps<PromoModalProps>(), {
  open: undefined,
  portal: true,
  dismissible: true,
  animation: 'wave'
})
const emits = defineEmits<PromoModalEmits>()
const slots = defineSlots<PromoModalSlots>()
const props = useComponentProps('promoModal', _props)
const appConfig = useAppConfig() as PromoModal['AppConfig']
const { screen, isBitrixMobile } = useDevice()
// Hydrate the same trigger on the server and client before checking viewport width.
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
  mobile: mobile.value,
  animation: props.animation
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
            <svg viewBox="0 0 240 216" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="120" cy="108" r="93" fill="currentColor" opacity=".09" />
              <ellipse
                cx="120"
                cy="198"
                rx="44"
                ry="6"
                fill="currentColor"
                opacity=".18"
              />
              <path fill="currentColor" d="M36 38q2 12 12 13-10 2-12 13-2-11-12-13 10-1 12-13Zm156-19q2 9 10 10-8 1-10 10-2-9-10-10 8-1 10-10Zm13 132q2 12 12 13-10 2-12 13-2-11-12-13 10-1 12-13Z" />
              <g stroke="#163965" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
                <path d="M88 133q-26 3-33 26c-4 17 19 13 36-6" fill="#d5edff" />
                <g v-if="props.animation === 'phone'" data-slot="phone" :class="b24ui.phone({ class: props.b24ui?.phone })">
                  <path d="M147 134q32 0 39-33l19 8q-4 50-58 47Z" fill="#d5edff" />
                  <g transform="rotate(-10 192 88)">
                    <rect
                      x="178"
                      y="51"
                      width="31"
                      height="62"
                      rx="7"
                      fill="#163965"
                    />
                    <rect
                      x="181"
                      y="55"
                      width="25"
                      height="54"
                      rx="4"
                      fill="#5ddacb"
                      stroke="none"
                    />
                    <circle cx="188" cy="62" r="3" fill="#163965" stroke="none" />
                    <path d="M211 85q-8-4-16 0t0 10q-8 4-1 10-4 10 9 12 17-2 8-32Z" fill="#fff" />
                  </g>
                  <path d="m180 117 17 9" stroke="currentColor" stroke-width="7" />
                </g>
                <g v-else data-slot="hand" :class="b24ui.hand({ class: props.b24ui?.hand })">
                  <path d="M151 132q26 2 32-21c2-9 10-10 12-2l2 5 6-14c4-9 16-4 14 5l-4 17q-8 35-60 36Z" fill="#fff" />
                  <path d="m180 124 18 12" stroke="currentColor" stroke-width="8" />
                </g>
                <path d="M76 130q4 52 43 54 39-2 45-54Z" fill="#d5edff" />
                <path d="M85 131q10 41 34 42 26-1 36-42" fill="#fff" stroke="none" />
                <path d="M83 138q12 14 35 14t39-18" stroke="currentColor" stroke-width="6" />
                <g transform="translate(132 154) rotate(-9)" stroke-width="2">
                  <path d="M-14 4Q-15-3-6-7q6-2 5-8Q7-13 9-6q8 5 5 13Q12 13 0 13T-14 4Z" fill="#ffd66d" stroke="#764724" />
                  <path d="M-11 5Q-11-1-5-4Q2-7 1-11Q10-6 8-3Q14 0 11 6Q9 10 0 10T-11 5Z" fill="#ffacc8" stroke="none" />
                  <path d="M-8 6Q-9 1-3-2L2-6M0 7Q-2 3 6-2M7 5l2-3" stroke="#fff5ed" stroke-width="3" />
                </g>
                <g transform="rotate(-7 115 90)">
                  <path d="M114 49V28" />
                  <circle cx="114" cy="25" r="8" fill="currentColor" />
                  <rect
                    x="42"
                    y="76"
                    width="147"
                    height="36"
                    rx="14"
                    fill="currentColor"
                  />
                  <rect
                    x="51"
                    y="43"
                    width="129"
                    height="96"
                    rx="40"
                    fill="#fff"
                  />
                  <rect
                    x="62"
                    y="64"
                    width="103"
                    height="60"
                    rx="28"
                    fill="#163965"
                  />
                  <path d="M75 102h5m61 0h5" stroke="#ffacc8" stroke-width="4" />
                  <path d="M86 93v-8m48 8v-8" stroke="#82efff" stroke-width="6" />
                  <path data-slot="mouth" :class="b24ui.mouth({ class: props.b24ui?.mouth })" d="M100 105q10 10 20 0" stroke="#82efff" stroke-width="6" />
                </g>
              </g>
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
