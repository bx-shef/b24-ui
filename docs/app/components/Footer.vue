<script setup lang="ts">
import RocketIcon from '@bitrix24/b24icons-vue/outline/RocketIcon'
import Bitrix24Icon from '@bitrix24/b24icons-vue/common-service/Bitrix24Icon'
import TelegramIcon from '@bitrix24/b24icons-vue/outline/TelegramIcon'

import TaskIcon from '@bitrix24/b24icons-vue/outline/CompleteTaskListIcon'
import { DEV_REQUEST_URL } from '~~/shared/devRequest'

const config = useRuntimeConfig()
const { b24DocsLink, tgLink } = useHeader()

// Кнопка «Настроить cookie» — только когда баннер согласия загружен (он есть, если подключена Метрика).
// Флаг ставится после монтирования, чтобы разметка сервера и браузера совпадала.
const canConfigureCookies = ref(false)
onMounted(() => {
  const check = () => {
    canConfigureCookies.value = !!window.BxConsent
  }
  check()
  if (!canConfigureCookies.value) {
    setTimeout(check, 3000)
  }
})

function openConsent() {
  window.BxConsent?.open()
}
</script>

<template>
  <hr class="vsk-iris-line">

  <B24Footer>
    <template #left>
      <div class="flex items-center gap-2">
        <Cornflower class="size-5" />
        <ProseP small accent="less">
          © 2026 ООО «БэИксШефБай»
        </ProseP>
      </div>
    </template>

    <template #right>
      <B24Button
        label="Запрос на разработку"
        :icon="TaskIcon"
        :to="DEV_REQUEST_URL"
        size="md"
      />
      <B24Button
        aria-label="Bitrix24 REST API"
        :icon="Bitrix24Icon"
        :to="b24DocsLink"
        target="_blank"
        size="md"
      />

      <B24Button
        aria-label="Bitrix24 UI в Telegram"
        :icon="TelegramIcon"
        :to="tgLink"
        target="_blank"
        size="md"
      />
      <B24Button
        label="Релизы"
        :icon="RocketIcon"
        :to="`${config.public.gitUrl}/releases`"
        target="_blank"
        size="md"
      />
    </template>

    <div class="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
      <NuxtLink :to="config.public.gitUrl" target="_blank" class="vsk-link text-legend text-(length:--ui-font-size-sm)">
        Основано на Bitrix24 UI и Nuxt UI. Опубликовано под лицензией MIT.
      </NuxtLink>
      <button
        v-if="canConfigureCookies"
        type="button"
        class="vsk-link text-legend text-(length:--ui-font-size-sm) underline-offset-4 hover:underline"
        @click="openConsent"
      >
        Настроить cookie
      </button>
    </div>
  </B24Footer>
</template>
