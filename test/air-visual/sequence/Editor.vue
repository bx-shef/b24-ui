<script setup>
import Fields from './Fields.vue'

defineProps({ invalid: Boolean })
defineEmits(['save', 'cancel'])
</script>

<template>
  <section class="grid gap-4 py-4">
    <h2 class="text-xl">
      Новый клиент
    </h2>
    <Fields :invalid="invalid" />
    <div class="flex gap-2">
      <B24Button label="Сохранить" color="air-primary" @click="$emit('save')" />
      <B24Button label="Отмена" color="air-secondary" @click="$emit('cancel')" />
    </div>
  </section>
</template>
