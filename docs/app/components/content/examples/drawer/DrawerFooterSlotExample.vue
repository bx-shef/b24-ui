<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'

const open = ref(false)
const footerId = useId()
const narrow = useMediaQuery('(width < 768px)', { ssrWidth: 768 })
const save = { label: 'Отправить', color: 'air-primary-success' as const }
const cancel = { label: 'Отмена', color: 'air-tertiary-no-accent' as const, onClick: close }
const actions = computed(() => narrow.value ? [save, cancel] : [cancel, save])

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
  <B24Drawer
    v-model:open="open"
    title="Drawer с подвалом"
    description="Пригодится, когда в Drawer нужна форма."
    close
    :b24ui="{ container: 'max-w-xl mx-auto' }"
  >
    <B24Button label="Открыть" use-dropdown :b24ui="{ trailingIcon: 'rotate-180' }" />

    <template #body>
      <Placeholder class="h-48" />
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
  </B24Drawer>
</template>
