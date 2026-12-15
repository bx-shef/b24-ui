<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'

const open = ref(false)
const narrow = useMediaQuery('(width < 768px)', { ssrWidth: 768 })
const save = { label: 'Сохранить', color: 'air-primary' as const, onClick: close }
const cancel = { label: 'Отмена', color: 'air-tertiary-no-accent' as const, onClick: close }
const details = { label: 'Полная версия', color: 'air-tertiary-no-accent' as const, class: 'md:me-auto' }
const actions = computed(() => narrow.value ? [save, cancel, details] : [details, cancel, save])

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
        :size="narrow ? 'lg' : 'md'"
      />
    </template>
  </B24Slideover>
</template>
