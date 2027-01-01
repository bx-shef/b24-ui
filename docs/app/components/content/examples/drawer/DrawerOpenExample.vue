<script setup lang="ts">
const open = ref(false)

defineShortcuts({
  o: () => open.value = !open.value
})
</script>

<template>
  <B24Button label="Открыть" use-dropdown :b24ui="{ trailingIcon: 'rotate-180' }" @click="open = true" />

  <B24Drawer v-model:open="open" title="Состояние управляется приложением" close>
    <template #body>
      <Placeholder class="h-48" />
    </template>
  </B24Drawer>
</template>
