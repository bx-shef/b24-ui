<script setup lang="ts">
import { ref } from 'vue'

const note = ref('')
const entries = ref(0)
const canEdit = ref(false)
</script>

<template>
  <form class="journal" @submit.prevent="entries++">
    <label for="note">
      Заметка о встрече
    </label>
    <textarea id="note" v-model="note" rows="3" required />
    <div class="actions">
      <B24Button type="submit" color="air-primary" label="Добавить" :disabled="!canEdit" />
      <output>Добавлено: {{ entries }}</output>
    </div>
  </form>
</template>

<style scoped>
.journal {
  display: grid;
  max-width: 520px;
  gap: 12px;
  padding: 16px;
}
textarea {
  padding: 10px;
  min-width: 0;
  border: 1px solid currentColor;
  border-radius: 8px;
}
.actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  align-items: center;
}
</style>
