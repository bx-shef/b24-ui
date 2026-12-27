<script setup lang="ts">
const size = ref<'sm' | 'md' | 'lg'>('sm')
const character = ref(true)
const opened = ref(0)
</script>

<template>
  <div class="flex flex-wrap items-center gap-4">
    <B24RadioGroup v-model="size" :items="['sm', 'md', 'lg']" orientation="horizontal" />
    <B24Switch v-model="character" label="Иллюстрация" />
    <B24PromoModal
      title="План недели"
      subtitle="До пятницы"
      :size="size"
      orientation="vertical"
      :character="character"
      :animation="false"
      :b24ui="{ cornflower: '[--b24ui-promo-start:#7356ef] [--b24ui-promo-middle:#db53a2] [--b24ui-promo-end:#ffae70]' }"
      :actions="[{ label: 'Понятно', color: 'air-primary' }]"
      @after:enter="opened++"
    >
      <B24Button label="Показать план" />
      <template #title="{ title }"><span class="text-balance">{{ title }}</span></template>
      <template #subtitle="{ subtitle }"><em>{{ subtitle }}</em></template>
      <template #body>
        <ul class="list-disc ps-5">
          <li>Согласовать сроки с командой.</li>
          <li>Отправить макеты заказчику.</li>
        </ul>
      </template>
    </B24PromoModal>
    <span role="status">Открытий {{ opened }}</span>
  </div>
</template>
