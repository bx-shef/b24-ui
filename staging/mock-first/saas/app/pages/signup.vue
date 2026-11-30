<script setup lang="ts">
definePageMeta({ layout: 'auth' })
const route = useRoute()
const plan = computed(() => ['Бригада', 'Сеть участков'].find((item) => item === route.query.plan))
useSeoMeta({ title: 'Регистрация · Маршрут', robots: 'noindex, follow' })
</script>

<template>
  <div class="grid gap-4">
    <h1 class="text-3xl font-bold">Регистрация в демо</h1>
    <p v-if="plan && route.query.cycle">
      Период расчёта — {{ route.query.cycle === 'year' ? 'год' : 'месяц' }}.
    </p>
    <DemoAccountForm label="Проверить регистрацию" :plan="plan" />
    <B24Link to="/login">Перейти ко входу</B24Link>
  </div>
</template>
