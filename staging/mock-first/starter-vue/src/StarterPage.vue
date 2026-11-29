<script setup lang="ts">
import { ref } from 'vue'

const confirmed = ref(false)
</script>

<template>
  <B24Container class="grid gap-4 py-8 text-(--ui-color-base-0)">
    <h1 class="text-3xl font-bold">
      Первый экран приложения
    </h1>
    <B24Card>
      <B24Button label="Проверить действие" @click="confirmed = true" />
      <p v-if="confirmed" class="mt-2" role="status">
        Действие выполнено в демонстрационном режиме.
      </p>
    </B24Card>
  </B24Container>
</template>
