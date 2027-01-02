<script setup lang="ts">
import type { NavigationMenuItem } from '@bxshefby/b24ui-nuxt'

const route = useRoute()

const items = computed<NavigationMenuItem[]>(() => [
  {
    label: 'Документация',
    to: '/docs/getting-started',
    active: route.path.startsWith('/docs/getting-started')
  },
  {
    label: 'Компоненты',
    to: '/docs/components',
    active: route.path.startsWith('/docs/components')
  },
  {
    label: 'REST API',
    to: 'https://apidocs.bitrix24.com',
    target: '_blank'
  },
  {
    label: 'Релизы',
    to: 'https://github.com/bx-shef/b24-ui/releases',
    target: '_blank'
  }
])

const line = 'origin-center transform-fill transition-[translate,rotate,opacity] duration-300 ease-out motion-reduce:transition-none'
</script>

<template>
  <B24Header>
    <template #title>
      <Logo class="h-6 w-auto" />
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

    <template #toggle="{ open, toggle, b24ui }">
      <B24Button
        size="sm"
        square
        :class="b24ui.toggle({ toggleSide: 'right' })"
        :aria-expanded="open"
        :aria-label="open ? 'Закрыть меню' : 'Открыть меню'"
        @click="toggle"
      >
        <svg
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
          class="size-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <line x1="4" y1="6" x2="20" y2="6" :class="[line, open && 'translate-y-[6px] rotate-45']" />
          <line x1="4" y1="12" x2="20" y2="12" :class="[line, open && 'opacity-0']" />
          <line x1="4" y1="18" x2="20" y2="18" :class="[line, open && '-translate-y-[6px] -rotate-45']" />
        </svg>
      </B24Button>
    </template>

    <template #body>
      <B24NavigationMenu :items="items" orientation="vertical" class="-mx-2.5" />
    </template>
  </B24Header>
</template>
