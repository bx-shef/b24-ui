<script setup lang="ts">
import { vMaska } from 'maska/vue'
</script>

<template>
  <div class="flex flex-col gap-2">
    <B24Input v-maska="'#### #### #### ####'" placeholder="4242 4242 4242 4242" icon="i-bx24-main-credit-debit-card" />

    <div class="flex items-center gap-2">
      <B24Input v-maska="'##/##'" placeholder="MM/YY" icon="i-bx24-outline-calendar" />
      <B24Input v-maska="'###'" placeholder="CVC" />
    </div>
  </div>
</template>
