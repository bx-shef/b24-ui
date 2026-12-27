<script setup lang="ts">
const { screen, isBitrixMobile } = useDevice()
const mobile = computed(() => screen.value.isMobile || isBitrixMobile.value)
</script>

<template>
  <B24PromoModal title="Проект создан" subtitle="Пригласите коллег в команду">
    <B24Button label="Свой блок целиком" />
    <template #content="{ title, subtitle, close }">
      <h2 aria-hidden="true" class="text-2xl font-bold text-label">
        {{ title }}
      </h2>
      <p class="mt-1 text-description">
        {{ subtitle }}
      </p>
      <div class="mt-6 flex flex-wrap justify-end gap-3" :class="{ 'flex-col': mobile }">
        <B24Button v-if="!mobile" color="air-tertiary-no-accent" label="Позже" @click="close()" />
        <B24Button color="air-primary" label="Пригласить" @click="close()" />
        <B24Button v-if="mobile" color="air-tertiary-no-accent" label="Позже" @click="close()" />
      </div>
    </template>
  </B24PromoModal>
</template>
