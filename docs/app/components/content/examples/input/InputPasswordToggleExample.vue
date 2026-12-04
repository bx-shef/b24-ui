<script setup lang="ts">
const show = ref(false)
const password = ref('')
</script>

<template>
  <B24Input
    v-model="password"
    placeholder="Пароль"
    :type="show ? 'text' : 'password'"
    :b24ui="{ trailing: 'pe-1' }"
  >
    <template #trailing>
      <B24Button
        size="sm"
        color="air-tertiary-no-accent"
        :icon="show ? 'i-bx24-outline-crossed-eye' : 'i-bx24-outline-observer'"
        :aria-label="show ? 'Скрыть пароль' : 'Показать пароль'"
        :aria-pressed="show"
        aria-controls="password"
        @click="show = !show"
      />
    </template>
  </B24Input>
</template>

<style>
/* Скрываем кнопку показа пароля в Edge */
::-ms-reveal {
    display: none;
}
</style>
