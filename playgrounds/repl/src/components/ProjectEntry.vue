<script setup lang="ts">
import GuestProject from './GuestProject.vue'

defineProps<{ github: string }>()
</script>

<template>
  <B24App>
    <main class="h-dvh overflow-auto">
      <div class="mx-auto flex max-w-3xl flex-col gap-5 p-4 sm:p-8">
        <h1 class="text-xl font-semibold">Импорт из GitHub</h1>
        <GuestProject :github="github" />
        <a class="underline" href="./">Открыть чистую песочницу</a>
      </div>
    </main>
  </B24App>
</template>
