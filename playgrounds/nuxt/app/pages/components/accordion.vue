<script setup lang="ts">
import type { AccordionItem } from '@bxshefby/b24ui-nuxt'

const items = [{
  label: 'Getting Started',
  icon: 'i-bx24-button-info-black',
  content: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed neque elit, tristique placerat feugiat ac, facilisis vitae arcu. Proin eget egestas augue. Praesent ut sem nec arcu pellentesque aliquet. Duis dapibus diam vel metus tempus vulputate.'
}, {
  label: 'Installation',
  icon: 'i-bx24-actions-download-3',
  disabled: true,
  content: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed neque elit, tristique placerat feugiat ac, facilisis vitae arcu. Proin eget egestas augue. Praesent ut sem nec arcu pellentesque aliquet. Duis dapibus diam vel metus tempus vulputate.'
}, {
  label: 'Theming',
  icon: 'i-bx24-outline-theme',
  content: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed neque elit, tristique placerat feugiat ac, facilisis vitae arcu. Proin eget egestas augue. Praesent ut sem nec arcu pellentesque aliquet. Duis dapibus diam vel metus tempus vulputate.'
}, {
  label: 'Layouts',
  icon: 'i-bx24-main-flipchart',
  content: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed neque elit, tristique placerat feugiat ac, facilisis vitae arcu. Proin eget egestas augue. Praesent ut sem nec arcu pellentesque aliquet. Duis dapibus diam vel metus tempus vulputate.'
}, {
  label: 'Components',
  slot: 'test' as const,
  icon: 'i-bx24-outline-layers',
  trailingIcon: 'i-bx24-actions-collapse',
  content: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed neque elit, tristique placerat feugiat ac, facilisis vitae arcu. Proin eget egestas augue. Praesent ut sem nec arcu pellentesque aliquet. Duis dapibus diam vel metus tempus vulputate.'
}, {
  label: 'Utilities',
  slot: 'custom' as const,
  icon: 'i-bx24-outline-services',
  content: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed neque elit, tristique placerat feugiat ac, facilisis vitae arcu. Proin eget egestas augue. Praesent ut sem nec arcu pellentesque aliquet. Duis dapibus diam vel metus tempus vulputate.'
}] satisfies AccordionItem[]

const types: ('single' | 'multiple')[] = ['single', 'multiple']
const attrs = reactive({
  type: types[0],
  collapsible: false,
  disabled: false,
  unmountOnHide: true
})
</script>

<template>
  <PlaygroundPage>
    <template #controls>
      <B24Select v-model="attrs.type" class="w-44" :items="types" placeholder="Type" size="xs" />
      <B24Switch v-if="attrs.type === 'single'" v-model="attrs.collapsible" label="Collapsible" size="xs" />
      <B24Switch v-model="attrs.disabled" label="Disabled" size="xs" />
      <B24Switch v-model="attrs.unmountOnHide" label="UnmountOnHide" size="xs" />
    </template>

    <template #default="{ cardVariant, cardBorderClass }">
      <B24Card
        :variant="cardVariant"
        :class="[cardBorderClass, 'mx-auto max-w-96 w-full']"
      >
        <B24Accordion
          :key="`${attrs.type}-${attrs.collapsible}-${attrs.disabled}-${attrs.unmountOnHide}`"
          v-bind="attrs"
          :items="items"
          class="w-full"
        >
          <template #body="{ item }">
            <p class="text-muted">
              {{ item.content }}
            </p>
          </template>

          <template #custom="{ item }">
            <p class="text-muted">
              Custom: {{ item.content }}
            </p>
          </template>
        </B24Accordion>
      </B24Card>
    </template>
  </PlaygroundPage>
</template>
