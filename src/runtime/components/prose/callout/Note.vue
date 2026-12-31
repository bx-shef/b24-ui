<script setup lang="ts">
import { useThemeIcons } from '../../../composables/useThemeIcons'
import Callout from '../Callout.vue'

const icons = useThemeIcons()
</script>

<template>
  <Callout color="air-secondary" :icon="icons.info">
    <slot mdc-unwrap="p" />
  </Callout>
</template>
