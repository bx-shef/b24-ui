<script setup lang="ts">
import LibraryLogo from '../../../../docs/app/components/Logo.vue'

defineProps<{
  collapsed?: boolean
}>()
</script>

<template>
  <LibraryLogo :collapsed="collapsed" aria-label="BX-Shef UI" />
</template>
