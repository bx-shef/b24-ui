<script setup lang="ts">
</script>

<template>
  <B24Popover :dismissible="false" :b24ui="{ content: 'p-4' }">
    <B24Button label="Открыть" />

    <template #content="{ close }">
      <div class="flex items-center gap-4 mb-4">
        <h2 class="text-legend font-(--ui-font-weight-semi-bold)">
          Popover без закрытия по действию вне окна
        </h2>

        <B24Button color="air-tertiary" icon="i-bx24-actions-cross-50" @click="close" />
      </div>

      <Placeholder class="size-full min-h-48" />
    </template>
  </B24Popover>
</template>
