<script setup lang="ts">
const items = [
  'https://picsum.photos/640/640?random=1',
  'https://picsum.photos/640/640?random=2',
  'https://picsum.photos/640/640?random=3',
  'https://picsum.photos/640/640?random=4',
  'https://picsum.photos/640/640?random=5',
  'https://picsum.photos/640/640?random=6'
]
</script>

<template>
  <B24Carousel
    arrows
    dots
    :items="items"
    :b24ui="{
      dots: 'static flex-nowrap justify-between gap-1 pt-4',
      dot: 'size-11 min-w-0 overflow-hidden rounded-lg bg-transparent data-[state=active]:bg-transparent opacity-50 hover:opacity-100 data-[state=active]:opacity-100 motion-safe:transition-opacity'
    }"
    class="w-full max-w-xs mx-auto"
  >
    <template #default="{ item }">
      <img
        :src="item"
        width="320"
        height="320"
        alt=""
        class="rounded-lg"
        loading="lazy"
      >
    </template>

    <template #dot="{ index }">
      <img
        :src="items[index]"
        width="44"
        height="44"
        alt=""
        class="size-full object-cover"
        loading="lazy"
      >
    </template>
  </B24Carousel>
</template>
