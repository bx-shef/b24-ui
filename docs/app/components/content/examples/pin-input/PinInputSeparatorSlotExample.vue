<script setup lang="ts">
</script>

<template>
  <B24PinInput :length="6" :separator="3" placeholder="○">
    <template #separator>
      <B24Icon name="i-bx24-actions-minus-40" class="size-4" />
    </template>
  </B24PinInput>
</template>
