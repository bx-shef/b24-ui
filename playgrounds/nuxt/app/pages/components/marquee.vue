<script setup lang="ts">
import theme from '#build/b24ui/marquee'

const orientations = Object.keys(theme.variants.orientation)

const orientation = ref('horizontal' as keyof typeof theme.variants.orientation)
const pauseOnHover = ref(false)
const reverse = ref(false)
const overlay = ref(false)

const icons = ['main-crm', 'main-tasks', 'main-chats-1', 'main-calendar-1', 'main-disk', 'main-mail']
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
      <B24Icon v-for="icon in icons" :key="icon" :name="`i-bx24-${icon}`" class="size-10 shrink-0" />
    </B24Marquee>
  </PlaygroundPage>
</template>
