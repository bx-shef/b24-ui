<script setup lang="ts">
const props = defineProps<{ ready: boolean, prompt: string, name: string }>()

const copyStatus = ref('')
const promptText = ref<HTMLTextAreaElement>()
const promptDetails = ref<HTMLDetailsElement>()

async function copy() {
  try {
    await navigator.clipboard.writeText(props.prompt)
    copyStatus.value = 'Промпт примера скопирован.'
  } catch {
    if (promptDetails.value) promptDetails.value.open = true
    promptText.value?.focus()
    promptText.value?.select()
    copyStatus.value = 'Текст выделен. Скопируйте его вручную.'
  }
}
</script>

<template>
  <div class="space-y-3 border-t border-(--ui-color-divider-default) p-5 sm:px-9">
    <div class="flex flex-wrap items-center gap-3">
      <B24Button
        label="Скопировать промпт примера"
        color="air-primary"
        :disabled="!ready"
        class="min-h-11 whitespace-normal"
        @click="copy"
      />
      <span role="status" class="text-sm text-description">{{ copyStatus }}</span>
    </div>
    <details ref="promptDetails">
      <summary class="min-h-11 cursor-pointer py-2 text-label">
        Промпт для шаблона Landing
      </summary>
      <textarea
        ref="promptText"
        :aria-label="name"
        readonly
        :value="prompt"
        rows="8"
        class="mt-2 w-full rounded-xl border border-(--ui-color-divider-default) bg-elevated p-3 text-sm text-label"
      />
    </details>
  </div>
</template>
