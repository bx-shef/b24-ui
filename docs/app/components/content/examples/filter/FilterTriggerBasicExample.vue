<script setup lang="ts">
import { ref } from 'vue'

const open = ref(false)
const search = ref('')
const submitted = ref('')
</script>

<template>
  <div class="w-full min-w-0 space-y-3">
    <B24FilterTrigger
      v-model:open="open"
      v-model:search="search"
      :summary="{ tokens: [] }"
      @clear="search = submitted = ''"
      @submit="submitted = search"
    />
    <p>Запрос · {{ submitted || '—' }}</p>
  </div>
</template>
