<script setup lang="ts">
import theme from '#build/b24ui/carousel'

const orientations = Object.keys(theme.variants.orientation)

const orientation = ref('horizontal' as keyof typeof theme.variants.orientation)
const toggles = reactive({
  loop: false,
  skipSnaps: false,
  draggable: true,
  arrows: false,
  dots: false,
  autoplay: false,
  autoScroll: false,
  autoHeight: false,
  fade: false,
  wheelGestures: false
})
const accentActive = ref(false)
const bind = computed(() => ({ ...toggles, orientation: orientation.value }))

const items = Array.from({ length: 6 }).map((_, index) => ({
  id: index,
  title: `Item ${index + 1}`,
  src: `https://picsum.photos/640/640?v=${index}`
}))
</script>

<template>
  <PlaygroundPage>
    <template #controls>
      <B24Select v-model="orientation" class="w-44" :items="orientations" placeholder="Ориентация" size="xs" />
      <B24Switch v-for="(_, key) in toggles" :key="key" v-model="toggles[key]" :label="key" size="xs" />
      <B24Switch v-model="accentActive" label="Акцент на активном слайде" size="xs" />
    </template>

    <div class="space-y-11 min-h-0">
      <template v-if="accentActive">
        <B24Carousel v-slot="{ item }" v-bind="bind" :items="items" :b24ui="{ item: 'basis-[70%] motion-safe:transition-opacity not-data-active:opacity-10', container: 'h-[352px]' }" class="w-full max-w-xl mx-auto">
          <img :src="item.src" class="rounded-lg">
        </B24Carousel>
      </template>
      <template v-else-if="toggles.autoHeight">
        <B24Carousel v-slot="{ item }" v-bind="bind" :items="items" :b24ui="{ viewport: 'motion-safe:transition-[height] duration-200' }" class="w-full max-w-md mx-auto">
          <img :src="item.src" class="rounded-lg">
        </B24Carousel>
      </template>
      <template v-else>
        <B24Carousel v-slot="{ item }" v-bind="bind" :items="items" class="w-[320px] mx-auto" :b24ui="{ container: 'h-[336px]' }">
          <img :src="item.src" class="rounded-lg">
        </B24Carousel>

        <template v-if="orientation === 'horizontal'">
          <B24Carousel v-slot="{ item }" v-bind="bind" :items="items" :b24ui="{ item: 'basis-1/3' }" class="w-full max-w-xs mx-auto">
            <img :src="item.src" class="rounded-lg">
          </B24Carousel>
        </template>
      </template>
    </div>
  </PlaygroundPage>
</template>
