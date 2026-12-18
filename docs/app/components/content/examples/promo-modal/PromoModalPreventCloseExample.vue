<script setup lang="ts">
const reviewed = ref(false)
const initialMessage = 'Проверьте список перед отправкой.'
const message = ref(initialMessage)

function reset() {
  reviewed.value = false
  message.value = initialMessage
}

function review() {
  reviewed.value = true
  message.value = 'В списке 3 задачи. Можно отправлять.'
}

function send(event: MouseEvent) {
  if (!reviewed.value) {
    event.preventDefault()
    message.value = 'Сначала нажмите «Проверить».'
  }
}
</script>

<template>
  <B24PromoModal
    title="Отправить задачи команде?"
    :dismissible="false"
    :actions="[
      { label: 'Отправить', color: 'air-primary', onClick: send },
      { label: 'Проверить', color: 'air-tertiary-no-accent', closeOnClick: false, onClick: review }
    ]"
    @close:prevent="message = 'Чтобы выйти без отправки, нажмите крестик.'"
    @after:leave="reset"
  >
    <B24Button label="Проверить перед отправкой" />
    <template #body>
      <p role="status">
        {{ message }}
      </p>
    </template>
  </B24PromoModal>
</template>
