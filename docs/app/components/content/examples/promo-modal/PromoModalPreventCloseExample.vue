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
const { screen, isBitrixMobile } = useDevice()
const mobile = computed(() => screen.value.isMobile || isBitrixMobile.value)
const primary = { key: 'primary', label: 'Отправить', color: 'air-primary' as const, onClick: send }
const secondary = { key: 'secondary', label: 'Проверить', color: 'air-tertiary-no-accent' as const, closeOnClick: false, onClick: review }
const actions = computed(() => mobile.value ? [primary, secondary] : [secondary, primary])
</script>

<template>
  <B24PromoModal
    title="Отправить задачи команде?"
    :dismissible="false"
    :actions="actions"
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
