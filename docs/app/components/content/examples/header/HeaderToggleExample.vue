<script setup lang="ts">
import type { NavigationMenuItem } from '@bxshefby/b24ui-nuxt'

const route = useRoute()

const items = computed<NavigationMenuItem[]>(() => [
  {
    label: 'Документация',
    to: '/docs/getting-started',
    icon: 'i-bx24-outline-play-l',
    active: route.path.startsWith('/docs/getting-started')
  },
  {
    label: 'Компоненты',
    to: '/docs/components',
    icon: 'i-bx24-outline-developer-resources',
    active: route.path.startsWith('/docs/components')
  },
  {
    label: 'REST API',
    to: 'https://apidocs.bitrix24.com',
    icon: 'i-bx24-common-service-bitrix24',
    target: '_blank'
  },
  {
    label: 'Релизы',
    to: 'https://github.com/bx-shef/b24-ui/releases',
    icon: 'i-bx24-social-github',
    target: '_blank'
  }
])
</script>

<template>
  <B24Header
    :toggle="{
      color: 'air-boost',
      rounded: true
    }"
  >
    <template #title>
      <Logo class="h-6 w-auto text-label" />
    </template>

    <B24NavigationMenu :items="items" />

    <template #right>
      <B24ColorModeButton />

      <B24Tooltip text="Открыть на GitHub" :kbds="['meta', 'G']">
        <B24Button
          to="https://github.com/bx-shef/b24-ui"
          target="_blank"
          icon="i-bx24-social-github"
          aria-label="GitHub"
        />
      </B24Tooltip>
    </template>

    <template #body>
      <B24NavigationMenu :items="items" orientation="vertical" class="-mx-2.5" />
    </template>
  </B24Header>
</template>
