<script setup lang="ts">
const templates = [
  { key: 'dashboard', title: 'Dashboard', description: 'Дашборд с многоколоночной раскладкой для сложных интерфейсов приложений.' },
  { key: 'starter', title: 'Starter', description: 'Минимальный шаблон, с которого удобно начать новый проект.' }
]
</script>

<template>
  <B24Container class="px-[22px] lg:px-8 py-8 sm:py-12">
    <div class="mb-6 sm:mb-8 sm:text-center">
      <h2 class="mb-2 text-3xl sm:text-4xl font-bold text-label">
        Готовые шаблоны
      </h2>
      <p class="mb-0 text-description text-(length:--ui-font-size-lg)">
        Запустите проект из шаблона и меняйте под себя.
      </p>
    </div>

    <div class="grid gap-4 sm:gap-6 md:grid-cols-2">
      <template v-for="framework in ['nuxt', 'vue']" :key="framework">
        <B24Card
          v-for="template in templates"
          :key="`${framework}-${template.key}`"
          variant="outline-alt"
          :class="`${framework}-only relative focus-within:outline-3 focus-within:outline-(--ui-color-design-outline-focused-stroke) hover:brightness-95`"
          :b24ui="{ body: 'p-0 sm:p-0' }"
        >
          <B24ColorModeImage
            :light="`/assets/templates/${framework}/${template.key}-light.png`"
            :dark="`/assets/templates/${framework}/${template.key}-dark.png`"
            :alt="`Шаблон ${template.title}`"
            loading="lazy"
            class="block w-full h-auto"
          />
          <template #footer>
            <div class="flex items-center justify-between gap-3">
              <div class="min-w-0">
                <div class="font-semibold text-label">
                  <NuxtLink to="/templates/" class="outline-none after:absolute after:inset-0">
                    {{ template.title }}
                  </NuxtLink>
                </div>
                <div class="text-sm text-description">
                  {{ template.description }}
                </div>
              </div>
              <span class="shrink-0 text-sm text-(--tai-accent)">Подробнее</span>
            </div>
          </template>
        </B24Card>
      </template>
    </div>

    <div class="mt-6 flex justify-center">
      <B24Button label="Все шаблоны" to="/templates/" color="air-secondary-accent-2" />
    </div>
  </B24Container>
</template>
