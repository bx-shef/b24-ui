<script setup lang="ts">
import theme from '#build/b24ui/prose/h1'
import { tv } from '#b24ui/utils/tv'

const styles = tv(theme)()
</script>

<template>
  <h2 :class="styles.base()">
    <slot />
  </h2>
</template>
