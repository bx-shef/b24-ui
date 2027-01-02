<script setup lang="ts">
const playing = ref(true)

const items = [
  'https://picsum.photos/468/468?random=1',
  'https://picsum.photos/468/468?random=2',
  'https://picsum.photos/468/468?random=3',
  'https://picsum.photos/468/468?random=4',
  'https://picsum.photos/468/468?random=5',
  'https://picsum.photos/468/468?random=6'
]
</script>

<template>
  <div class="grid w-full gap-10">
    <B24Carousel
      v-slot="{ item }"
      v-model:playing="playing"
      loop
      dots
      arrows
      :autoplay="{ delay: 2000 }"
      :items="items"
      :b24ui="{ item: 'basis-1/3' }"
    >
      <img
        :src="item"
        width="234"
        height="234"
        alt=""
        class="rounded-lg"
        loading="lazy"
      >
    </B24Carousel>
    <B24Button
      color="air-secondary-no-accent"
      :label="playing ? 'Приостановить' : 'Запустить автопрокрутку'"
      class="justify-self-center"
      @click="playing = !playing"
    />
  </div>
</template>
