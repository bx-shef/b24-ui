<script setup>
import { inject } from 'vue'
import Contact from './Contact.vue'

defineProps({ invalid: Boolean })
const draft = inject('clientDraft')
</script>

<template>
  <B24Form :state="draft" class="grid gap-4">
    <B24FormField label="Компания" name="company" :error="invalid ? 'Введите минимум два символа' : undefined">
      <B24Input v-model="draft.company" class="w-full" placeholder="Название" />
    </B24FormField>
    <Contact field="first" />
    <Contact field="second" />
    <p class="text-sm">
      Черновик сотрудника
    </p>
  </B24Form>
</template>
