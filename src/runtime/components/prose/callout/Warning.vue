<script setup lang="ts">
import { useThemeIcons } from '../../../composables/useThemeIcons'
import Callout from '../Callout.vue'

const icons = useThemeIcons()
</script>

<template>
  <Callout color="air-primary-warning" :icon="icons.warning">
    <slot mdc-unwrap="p" />
  </Callout>
</template>
