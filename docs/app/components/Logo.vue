<script setup lang="ts">
import Cornflower from './Cornflower.vue'

// Логотип сайта: знак «Василёк» (Cornflower.vue — один знак на весь сайт) и название «UI» шрифтом Inter Tight 700,
// как у соседа bx-shef/b24-js-sdk («Василёк» + «JS SDK»). Товарного логотипа Bitrix24 здесь нет.
defineProps<{
  collapsed?: boolean
}>()
</script>

<template>
  <svg
    :viewBox="collapsed ? '0 0 24 24' : '0 0 54 24'"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label="Bitrix24 UI"
  >
    <Cornflower x="0" y="0" width="24" height="24" />
    <text
      v-if="!collapsed"
      x="32"
      y="18"
      fill="currentColor"
      font-size="17"
      font-weight="700"
      letter-spacing="-0.2"
      style="font-family: 'Inter Tight', var(--ui-font-family-primary, system-ui), sans-serif"
    >UI</text>
  </svg>
</template>
