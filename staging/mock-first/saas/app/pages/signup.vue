<script setup lang="ts">
const route = useRoute()
const plan = computed(() => ['Команда', 'Компания'].find(item => item === route.query.plan))
</script>

<template>
  <B24Container class="grid gap-4 py-8 text-(--ui-color-base-0)">
    <h1 class="text-3xl font-bold">
      Регистрация в демо
    </h1>
    <DemoAccountForm label="Проверить регистрацию" :plan="plan" />
  </B24Container>
</template>
