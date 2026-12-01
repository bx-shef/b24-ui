<script setup lang="ts">
import { ru } from '@bxshefby/b24ui-nuxt/locale'
import GitHubIcon from '@bitrix24/b24icons-vue/social/GitHubIcon'
import Bitrix24Icon from '@bitrix24/b24icons-vue/common-service/Bitrix24Icon'
import TelegramIcon from '@bitrix24/b24icons-vue/outline/TelegramIcon'
const route = useRoute()
const canonical = computed(() => new URL(route.path, 'https://starter.templates.bx-shef.by').href)
useHead(() => ({ link: [{ rel: 'canonical', href: canonical.value }] }))
useSeoMeta({ ogUrl: () => canonical.value })

const tgLink = computed(() => {
  return typeof window !== 'undefined' && window.navigator?.language.includes('ru')
    ? 'https://t.me/bitrix24apps'
    : 'https://t.me/b24_dev'
})
</script>

<template>
  <B24App :locale="ru">
    <B24Header>
      <template #left>
        <NuxtLink to="/" class="flex items-center gap-2">
          <span class="font-bold">Классная комната</span>
          <AppLogo class="hidden h-10 w-auto shrink-0 sm:block" />
        </NuxtLink>

        <TemplateMenu />
      </template>

      <template #right>
        <B24ColorModeButton :content="{ align: 'end', side: 'bottom' }" />
        <ClientOnly>
          <B24Button
            :to="tgLink"
            target="_blank"
            aria-label="Telegram"
            color="air-tertiary-no-accent"
            :icon="TelegramIcon"
            size="sm"
          />
          <template #fallback>
            <B24Skeleton accent="less" class="size-7 rounded-[8px]" />
          </template>
        </ClientOnly>
        <B24Button
          to="https://github.com/bx-shef/b24-ui-template-starter"
          target="_blank"
          class="hidden sm:inline-flex"
          aria-label="GitHub"
          color="air-tertiary-no-accent"
          :icon="GitHubIcon"
          size="sm"
        />
      </template>
    </B24Header>

    <B24Main>
      <NuxtPage />
    </B24Main>

    <B24Separator :icon="Bitrix24Icon" />

    <B24Footer>
      <template #left>
        <ProseP small accent="less" class="mb-0">
          Классная комната · Пример для школы • &copy; {{ new Date().getFullYear() }}
        </ProseP>
      </template>
      <template #right
        ><TemplateTools /><B24Button
          :icon="GitHubIcon"
          color="air-tertiary-no-accent"
          aria-label="GitHub"
          to="https://github.com/bx-shef/b24-ui-template-starter"
      /></template>
    </B24Footer>
  </B24App>
</template>
