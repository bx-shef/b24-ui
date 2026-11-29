<script setup lang="ts">
defineProps<{
  items: { title: string, description?: string, iconName: string, to?: string, to_vue?: string }[]
}>()

const icons: Record<string, string> = {
  components: 'i-bx24-outline-apps',
  design: 'i-bx24-outline-palette',
  a11y: 'i-bx24-button-eye-opened-black',
  frameworks: 'i-bx24-editor-enclose-text-in-code-tag',
  dark: 'i-bx24-solid-moon',
  i18n: 'i-bx24-solid-earth'
}
</script>

<template>
  <B24Container class="px-[22px] lg:px-8 py-8 sm:py-12">
    <h2 class="mb-6 sm:mb-8 sm:text-center text-3xl sm:text-4xl font-bold text-label">
      Почему Bitrix24 UI
    </h2>
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <B24Card
        v-for="item in items"
        :key="item.title"
        variant="outline-alt"
        class="relative h-full focus-within:outline-3 focus-within:outline-(--ui-color-design-outline-focused-stroke) hover:brightness-95"
      >
        <div class="flex flex-col gap-3">
          <B24Icon :name="icons[item.iconName]!" class="size-8 text-(--tai-accent)" aria-hidden="true" />
          <h3 class="mb-0 text-xl font-semibold text-label">
            <template v-if="item.to">
              <NuxtLink :to="item.to" :class="['outline-none after:absolute after:inset-0', item.to_vue && 'nuxt-only']">
                {{ item.title }}
              </NuxtLink>
              <NuxtLink v-if="item.to_vue" :to="item.to_vue" class="vue-only outline-none after:absolute after:inset-0">
                {{ item.title }}
              </NuxtLink>
            </template>
            <template v-else>
              {{ item.title }}
            </template>
          </h3>
          <p class="mb-0 text-description">
            {{ item.description }}
          </p>
        </div>
      </B24Card>
    </div>
  </B24Container>
</template>
