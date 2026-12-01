<script setup lang="ts">
const emit = defineEmits<{ complete: [] }>()
defineProps<{ label: string; plan?: string }>()

const fields = [
  { name: 'email', type: 'email', label: 'Email', autocomplete: 'email' },
  { name: 'password', type: 'password', label: 'Демо-пароль', autocomplete: 'off' }
] as const
const sent = ref(false)

function complete() {
  if (sent.value) return
  sent.value = true
  emit('complete')
}
function validate(values: Record<string, unknown>) {
  const errors = []
  if (!/^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/.test(String(values.email ?? '').trim())) {
    errors.push({ name: 'email', message: 'Укажите корректный email.' })
  }
  if (String(values.password ?? '').length < 8) {
    errors.push({ name: 'password', message: 'Введите не менее 8 символов.' })
  }
  return errors
}
</script>

<template>
  <p v-if="plan">Тариф «{{ plan }}»</p>
  <B24AuthForm
    class="max-w-md"
    :fields="[...fields]"
    :validate="validate"
    :validate-on="[]"
    :submit="{ label, color: 'air-primary' }"
    @input="sent = false"
    @submit="complete"
  />
  <p v-if="sent" role="status">Форма заполнена. Данные остались в браузере.</p>
</template>
