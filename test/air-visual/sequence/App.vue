<script setup>
import { provide, ref } from 'vue'
import Editor from './Editor.vue'

const open = ref(true)
const draft = ref({ company: '', first: '', second: '' })
provide('clientDraft', draft)
const saved = ref([])
const invalid = ref(false)
function close() {
  draft.value = { company: '', first: '', second: '' }
  invalid.value = false
  open.value = false
}
function save() {
  invalid.value = draft.value.company.trim().length < 2
  if (invalid.value) return
  saved.value.push({ ...draft.value })
  close()
}
</script>

<template>
  <B24App>
    <main class="mx-auto max-w-2xl p-4">
      <h1 class="text-2xl font-semibold">
        Клиенты
      </h1>
      <B24Button v-if="!open" label="Новый клиент" @click="open = true" />
      <Editor v-else :invalid="invalid && draft.company.trim().length < 2" @save="save" @cancel="close" />
      <output hidden>
        {{ JSON.stringify(saved) }}
      </output>
    </main>
  </B24App>
</template>
