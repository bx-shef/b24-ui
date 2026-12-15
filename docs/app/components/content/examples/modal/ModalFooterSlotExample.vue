<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'

const open = ref(false)
const narrow = useMediaQuery('(width < 768px)', { ssrWidth: 768 })
const save = { label: 'Отправить', color: 'air-primary-success' as const }
const cancel = { label: 'Отмена', color: 'air-tertiary-no-accent' as const, onClick: close }
const actions = computed(() => narrow.value ? [save, cancel] : [cancel, save])

// Vue can blur an active button when it moves the action to a new position.
watch(narrow, async () => {
  const active = document.activeElement
  if (!(active instanceof HTMLElement) || !active.hasAttribute('data-example-footer-action')) return
  await nextTick()
  if (active.isConnected && document.activeElement === document.body) active.focus({ preventScroll: true })
})

function close() {
  open.value = false
}
</script>

<template>
  <B24Modal v-model:open="open" title="Модальное окно с подвалом" description="Пригодится, когда в модальном окне нужна форма.">
    <B24Button label="Открыть" />

    <template #body>
      <Placeholder class="h-48" />
    </template>

    <template #footer>
      <B24Button
        v-for="action in actions"
        :key="action.label"
        v-bind="action"
        data-example-footer-action
        :size="narrow ? 'lg' : 'md'"
      />
    </template>
  </B24Modal>
</template>
