<script setup lang="ts">
const shots = [
  { src: '/b24ui/assets/templates/nuxt/dashboard-light.png', alt: 'Шаблон панели, светлая тема' },
  { src: '/b24ui/assets/templates/nuxt/starter-light.png', alt: 'Стартовый шаблон, светлая тема' },
  { src: '/b24ui/assets/templates/nuxt/dashboard-dark.png', alt: 'Шаблон панели, тёмная тема' },
  { src: '/b24ui/assets/templates/nuxt/starter-dark.png', alt: 'Стартовый шаблон, тёмная тема' }
]

const columns = [
  { reverse: true, shots, root: '[--duration:40s] absolute w-[460px] -start-[100px] -top-[300px] h-[940px] transform-3d rotate-x-55 rotate-y-0 rotate-z-30' },
  { reverse: false, shots: [...shots].reverse(), root: '[--duration:40s] absolute w-[460px] -top-[400px] start-[480px] h-[1160px] transform-3d rotate-x-55 rotate-y-0 rotate-z-30' },
  { reverse: true, shots, root: 'hidden md:flex [--duration:40s] absolute w-[460px] -top-[300px] start-[1020px] h-[1060px] transform-3d rotate-x-55 rotate-y-0 rotate-z-30' }
]
</script>

<template>
  <div class="relative w-full h-[400px] bg-(--ui-color-bg-content-secondary) overflow-hidden">
    <B24Marquee
      v-for="(column, index) in columns"
      :key="index"
      :reverse="column.reverse"
      orientation="vertical"
      :overlay="false"
      :b24ui="{ root: column.root }"
    >
      <img
        v-for="shot in column.shots"
        :key="shot.src"
        :src="shot.src"
        width="460"
        height="258"
        :alt="shot.alt"
        loading="lazy"
        class="aspect-video border border-(--ui-color-divider-default) rounded-lg bg-white"
      >
    </B24Marquee>
  </div>
</template>
