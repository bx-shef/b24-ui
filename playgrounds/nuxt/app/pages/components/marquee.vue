<script setup lang="ts">
import theme from '#build/b24ui/marquee'

const orientations = Object.keys(theme.variants.orientation)

const orientation = ref('horizontal' as keyof typeof theme.variants.orientation)
const pauseOnHover = ref(false)
const reverse = ref(false)
const overlay = ref(false)
</script>

<template>
  <PlaygroundPage>
    <template #controls>
      <B24Select v-model="orientation" class="w-44" :items="orientations" placeholder="Orientation" size="xs" />
      <B24Switch v-model="pauseOnHover" label="Pause" size="xs" />
      <B24Switch v-model="reverse" label="Reverse" size="xs" />
      <B24Switch v-model="overlay" label="Overlay" size="xs" />
    </template>

    <B24Marquee
      :orientation="orientation"
      :pause-on-hover="pauseOnHover"
      :reverse="reverse"
      :overlay="overlay"
      class="data-[orientation=horizontal]:w-lg data-[orientation=vertical]:h-96"
    >
      <B24Icon name="i-bx24-common-service-bitrix24" class="size-10 shrink-0" />
      <B24Icon name="i-bx24-common-service-google" class="size-10 shrink-0" />
      <B24Icon name="i-bx24-common-service-microsoft" class="size-10 shrink-0" />
      <B24Icon name="i-bx24-common-service-apple" class="size-10 shrink-0" />
      <B24Icon name="i-bx24-common-service-dropbox" class="size-10 shrink-0" />
      <B24Icon name="i-bx24-common-service-yandex" class="size-10 shrink-0" />
    </B24Marquee>
  </PlaygroundPage>
</template>
