<script setup lang="ts">
import { ref } from 'vue'

const open = ref(false)
const removed = ref(false)
function removeCopy() {
  removed.value = true
  open.value = false
}
</script>

<template>
  <B24Modal
    v-model:open="open"
    title="Удалить резервную копию проекта?"
    description="Вы больше не сможете восстановить эту версию."
    :confirm="{
      layout: 'illustrated',
      warning: true,
      actions: [
        { key: 'confirm', label: 'Удалить копию' },
        { key: 'cancel', label: 'Отмена' }
      ]
    }"
    @confirm="removeCopy"
  >
    <B24Button label="Удаление копии" @click="removed = false" />

    <template #illustration>
      <div class="rounded-full bg-(--ui-color-design-tinted-bg) p-5">
        <B24Icon name="i-bx24-outline-folder" class="size-14 text-(--ui-color-accent-main-primary)" />
      </div>
    </template>

    <template #body>
      <ul role="list" class="mt-4 grid gap-3">
        <li><B24PageFeature title="Текущие файлы останутся в проекте." /></li>
        <li><B24PageFeature title="Ссылки на копию перестанут работать." /></li>
      </ul>
    </template>

    <template #finePrint>
      Пример работает без доступа к файлам.
    </template>
  </B24Modal>
  <p v-if="removed" role="status">
    Удаление подтверждено только в примере.
  </p>
</template>
