<script setup lang="ts">
</script>

<template>
  <B24Theme
    :props="{
      button: { color: 'air-boost', size: 'lg' },
      tooltip: { delayDuration: 0, arrow: true }
    }"
  >
    <div class="flex items-center gap-2">
      <B24Tooltip text="Наследует delayDuration из темы">
        <B24Button label="Наведите на меня" />
      </B24Tooltip>
      <B24Button label="С иконкой" icon="i-bx24-outline-rocket" />
      <B24Button icon="i-bx24-outline-ai-stars" square />
    </div>
  </B24Theme>
</template>
