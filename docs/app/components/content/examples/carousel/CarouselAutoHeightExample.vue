<script setup lang="ts">
const items = [
  'https://picsum.photos/640/640?random=1',
  'https://picsum.photos/640/320?random=2',
  'https://picsum.photos/640/640?random=3',
  'https://picsum.photos/640/320?random=4',
  'https://picsum.photos/640/640?random=5',
  'https://picsum.photos/640/320?random=6'
]
</script>

<template>
  <B24Carousel
    v-slot="{ item, index }"
    auto-height
    arrows
    dots
    :items="items"
    :b24ui="{
      viewport: 'motion-safe:transition-[height]',
      controls: 'absolute -top-8 inset-x-12',
      dots: '-top-7',
      dot: 'w-6 h-1'
    }"
    class="w-full max-w-xs mx-auto"
  >
    <img :src="item" width="320" :height="index % 2 === 0 ? 320 : 160" class="w-full rounded-lg" loading="lazy">
  </B24Carousel>
</template>
