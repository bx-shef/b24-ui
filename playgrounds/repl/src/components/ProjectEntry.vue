<script setup lang="ts">
import { ref } from 'vue'
import App from '../App.vue'
import GuestProject from './GuestProject.vue'

const props = defineProps<{ initialState?: string, github?: string }>()
const files = props.initialState
  ? JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(props.initialState.slice(1)), c => c.charCodeAt(0)))) as Record<string, string>
  : undefined
const trusted = ref(false)
</script>

<template>
  <App v-if="trusted && initialState" :initial-state="initialState" />
  <B24App v-else>
    <main class="h-dvh overflow-auto">
      <div class="mx-auto flex max-w-3xl flex-col gap-5 p-4 sm:p-8">
        <h1 class="text-xl font-semibold">Проект в Play</h1>
        <GuestProject :files="files" :github="github" :source="files ? 'Снимок из ссылки Play' : undefined" />
        <div v-if="initialState" class="flex flex-col gap-2 border-t pt-4">
          <p>Полный редактор запускает код примера с доступом к сети. Открывайте только проверенные исходники.</p>
          <B24Button color="air-secondary" label="Доверяю коду, открыть в редакторе" @click="trusted = true" />
        </div>
        <a class="underline" href="./">Открыть чистую песочницу</a>
      </div>
    </main>
  </B24App>
</template>
