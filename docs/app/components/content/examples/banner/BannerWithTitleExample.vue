<script setup lang="ts">
import type { BannerProps } from '@bxshefby/b24ui-nuxt'

const { id = 'example' } = defineProps<{
  id?: string
  title?: string
  color?: BannerProps['color']
  closeIcon?: string
}>()

function onClose() {
  localStorage.removeItem(`banner-${id}`)

  setTimeout(() => {
    document.querySelector('html')?.classList.remove('hide-banner')
  }, 1000)
}

onBeforeMount(() => {
  localStorage.removeItem(`banner-${id}`)
})
</script>

<template>
  <B24Banner
    :id="id"
    :title="title || 'Пробный период подписки закончился. Оформите подписку, чтобы продолжить пользоваться всеми приложениями.'"
    :color="color"
    class="edge-light"
    close-icon="i-bx24-outline-circle-cross"
    close
    @close="onClose"
  />
</template>
