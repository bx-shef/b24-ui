<script setup lang="ts">
import TaskIcon from '@bitrix24/b24icons-vue/outline/CompleteTaskListIcon'
import TelegramIcon from '@bitrix24/b24icons-vue/social/TelegramIcon'
import { DEV_REQUEST_URL } from '~~/shared/devRequest'

const { tgLink } = useHeader()
</script>

<template>
  <B24Container class="px-[22px] lg:px-8 py-8 sm:py-12 pb-12 sm:pb-20">
    <div class="rounded-(--ui-border-radius-md) border border-(--ui-color-divider-accent) bg-(--ui-color-design-outline-bg-alt) px-5 py-8 sm:px-10 sm:py-12 text-center">
      <h2 class="mb-2 text-3xl sm:text-4xl font-bold text-label">
        Нужна помощь с интерфейсом?
      </h2>
      <p class="mx-auto mb-6 max-w-2xl text-description text-(length:--ui-font-size-lg)">
        Опишите задачу, и мы подскажем решение. Или спросите у разработчиков, которые уже работают с Bitrix24 UI.
      </p>
      <div class="flex flex-wrap items-center justify-center gap-3">
        <B24Button label="Запрос на разработку" :icon="TaskIcon" :to="DEV_REQUEST_URL" color="air-primary" size="md" />
        <B24Button
          label="Сообщество"
          :icon="TelegramIcon"
          :to="tgLink"
          target="_blank"
          color="air-secondary"
          size="md"
        />
      </div>
    </div>
  </B24Container>
</template>
