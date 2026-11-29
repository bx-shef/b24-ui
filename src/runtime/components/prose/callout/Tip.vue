<script setup lang="ts">
import icons from '../../../dictionary/components'
import Callout from '../Callout.vue'
</script>

<template>
  <Callout color="air-primary-success" :icon="icons.tip">
    <slot mdc-unwrap="p" />
  </Callout>
</template>
