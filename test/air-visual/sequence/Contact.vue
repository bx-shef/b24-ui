<script setup>
import { inject } from 'vue'

defineProps({ field: { type: String, required: true }, caption: { type: String, default: '' } })
const draft = inject('clientDraft')
</script>

<template>
  <div>
    <B24FormField label="Контакт">
      <B24Input v-model="draft[field]" class="w-full" placeholder="Имя" />
    </B24FormField>
  </div>
</template>
