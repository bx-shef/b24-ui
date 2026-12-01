<script setup lang="ts">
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

  <!-- Кнопки справа переносятся: на 360 px «Релизы» выходили за край (контракт сайтов, bx-shef/b24-ui#193) -->
  <B24Footer :b24ui="{ right: 'flex-wrap gap-y-1.5' }">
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
        icon="i-bx24-outline-complete-task-list"
        :to="DEV_REQUEST_URL"
        size="md"
      />
      <B24Button
        aria-label="Bitrix24 REST API"
        icon="i-bx24-common-service-bitrix24"
        :to="b24DocsLink"
        target="_blank"
        size="md"
      />

      <B24Button
        aria-label="Bitrix24 UI в Telegram"
        icon="i-bx24-outline-telegram"
        :to="tgLink"
        target="_blank"
        size="md"
      />
      <B24Button
        label="Релизы"
        icon="i-bx24-outline-rocket"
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
