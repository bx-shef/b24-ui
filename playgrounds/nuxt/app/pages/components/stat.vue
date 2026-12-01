<script setup lang="ts">
import theme from '#build/b24ui/stat'

const sizes = Object.keys(theme.variants.size)
const trends = Object.keys(theme.variants.trend)
</script>

<template>
  <div class="grid gap-4 sm:grid-cols-3">
    <B24Stat label="Сделок в работе" :value="12" />
    <B24Stat label="Выручка" value="278 149 BYN" hint="26 сделок" trend="up" />
    <B24Stat label="Просрочено" :value="4" hint="задач" trend="down" />
    <B24Stat v-for="size in sizes" :key="size" :size="size as any" :label="`size ${size}`" value="1 024" />
    <B24Stat v-for="trend in trends" :key="trend" :trend="trend as any" :label="`trend ${trend}`" value="7" />
  </div>
</template>
