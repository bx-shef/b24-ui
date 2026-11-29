<script setup lang="ts">
import ComponentsIcon from '@bitrix24/b24icons-vue/outline/AppsIcon'
import PaletteIcon from '@bitrix24/b24icons-vue/outline/PaletteIcon'
import AccessibilityIcon from '@bitrix24/b24icons-vue/button/EyeOpenedIcon'
import CodeIcon from '@bitrix24/b24icons-vue/editor/EncloseTextInCodeTagIcon'
import MoonIcon from '@bitrix24/b24icons-vue/solid/MoonIcon'
import EarthIcon from '@bitrix24/b24icons-vue/solid/EarthIcon'

defineProps<{
  items: { title: string, description?: string, iconName: string, to?: string, to_vue?: string }[]
}>()

const icons: Record<string, any> = {
  components: ComponentsIcon,
  design: PaletteIcon,
  a11y: AccessibilityIcon,
  frameworks: CodeIcon,
  dark: MoonIcon,
  i18n: EarthIcon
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
          <component :is="icons[item.iconName]" class="size-8 text-(--tai-accent)" aria-hidden="true" />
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
