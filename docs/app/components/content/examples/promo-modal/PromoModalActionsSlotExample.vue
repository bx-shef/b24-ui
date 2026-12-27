<script setup lang="ts">
const { screen, isBitrixMobile } = useDevice()
const mobile = computed(() => screen.value.isMobile || isBitrixMobile.value)
</script>

<template>
  <B24PromoModal title="Сохранить черновик?" subtitle="Вы сможете вернуться к нему позже.">
    <B24Button label="Свои кнопки" />
    <template #actions="{ close }">
      <B24Button v-if="!mobile" color="air-tertiary-no-accent" label="Отмена" @click="close()" />
      <B24Button color="air-primary" label="Сохранить" @click="close()" />
      <B24Button v-if="mobile" color="air-tertiary-no-accent" label="Отмена" @click="close()" />
    </template>
  </B24PromoModal>
</template>
