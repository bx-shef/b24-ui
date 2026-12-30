<script setup lang="ts">
import { ref } from 'vue'

const company = ref('')
const saves = ref(0)
</script>

<template>
  <form class="draft" @submit.prevent="saves++">
    <label for="company">
      Название компании
    </label>
    <input id="company" v-model="company" required>
    <footer>
      <B24Button type="submit" label="Сохранить" color="air-primary" />
    </footer>
    <output>Сохранений: {{ saves }}</output>
  </form>
</template>

<style scoped>
.draft {
  display: grid;
  gap: 16px;
  max-width: 440px;
  padding: 20px;
}
input {
  border: 1px solid currentColor;
  border-radius: 8px;
  padding: 8px;
  min-width: 0;
}
footer {
  position: relative;
}
@media (max-width: 600px) {
  footer::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 12px;
    box-shadow: 0 1px 4px rgb(0 0 0 / 10%);
    z-index: 2;
    pointer-events: none;
  }
}
</style>
