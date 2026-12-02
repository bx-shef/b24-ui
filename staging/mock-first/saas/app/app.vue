<script setup lang="ts">
import { ru } from '@bxshefby/b24ui-nuxt/locale'
const route = useRoute()
const canonical = computed(() => new URL(route.path, 'https://saas.templates.bx-shef.by').href)
useHead(() => ({ link: [{ rel: 'canonical', href: canonical.value }] }))
const socialImage = computed(() =>
  route.path === '/'
    ? 'https://saas.templates.bx-shef.by/og.png'
    : 'https://saas.templates.bx-shef.by/og' + route.path.replace(/\/$/, '') + '.png'
)
useSeoMeta({
  ogUrl: () => canonical.value,
  ogImage: () => socialImage.value,
  twitterImage: () => socialImage.value
})
useColorMode()
</script>
<template>
  <B24App :locale="ru"
    ><NuxtLayout><NuxtPage /></NuxtLayout
  ></B24App>
</template>
