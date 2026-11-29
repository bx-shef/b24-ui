<script setup lang="ts">
defineProps<{ label: string, plan?: string }>()

const state = reactive({ email: '', password: '' })
const sent = ref(false)

function validate(values: typeof state) {
  const errors = []
  if (!/^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/.test(values.email.trim())) {
    errors.push({ name: 'email', message: 'Укажите корректный email.' })
  }
  if (values.password.length < 8) {
    errors.push({ name: 'password', message: 'Введите не менее 8 символов.' })
  }
  return errors
}
</script>

<template>
  <p v-if="plan">
    Тариф «{{ plan }}»
  </p>
  <B24Form :state="state" :validate="validate" :validate-on="[]" class="grid justify-items-start gap-4" novalidate @submit="sent = true">
    <B24FormField label="Email" name="email">
      <B24Input v-model="state.email" type="email" autocomplete="email" @update:model-value="sent = false" />
    </B24FormField>
    <B24FormField label="Демо-пароль" name="password">
      <B24Input v-model="state.password" type="password" autocomplete="off" @update:model-value="sent = false" />
    </B24FormField>
    <B24Button type="submit" :label="label" />
    <p v-if="sent" role="status">
      Форма заполнена. Данные остались в браузере.
    </p>
  </B24Form>
</template>
