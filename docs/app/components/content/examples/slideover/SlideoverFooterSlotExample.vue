<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'

const open = ref(false)
const footerId = useId()
const narrow = useMediaQuery('(width < 768px)', { ssrWidth: 768 })
const save = { label: 'Сохранить', color: 'air-primary' as const, onClick: close }
const cancel = { label: 'Отмена', color: 'air-tertiary-no-accent' as const, onClick: close }
const details = { label: 'Полная версия', color: 'air-tertiary-no-accent' as const, class: 'md:me-auto' }
const actions = computed(() => narrow.value ? [save, cancel, details] : [details, cancel, save])

// Vue can blur an active button when it moves the action to a new position.
watch(narrow, async () => {
  const active = document.activeElement
  if (!open.value || !(active instanceof HTMLElement) || active.dataset.exampleFooterAction !== footerId) return
  await nextTick()
  if (open.value && active.isConnected && document.activeElement === document.body) active.focus({ preventScroll: true })
})

function close() {
  open.value = false
}
</script>

<template>
  <B24Slideover
    v-model:open="open"
    title="Боковая панель с подвалом"
    description="Пригодится, когда в боковой панели нужна форма."
  >
    <B24Button label="Открыть" />

    <template #body>
      <Placeholder class="h-full" />
    </template>

    <template #footer>
      <B24Button
        v-for="action in actions"
        :key="action.label"
        v-bind="action"
        :data-example-footer-action="footerId"
        :size="narrow ? 'lg' : 'md'"
      />
    </template>
  </B24Slideover>
</template>
