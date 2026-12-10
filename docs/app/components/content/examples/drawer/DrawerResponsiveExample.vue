<script lang="ts" setup>
const formId = useId()
const open = ref(false)
const state = reactive({ email: '' })
</script>

<template>
  <B24Modal v-model:open="open" title="Изменить профиль" description="Введите адрес для уведомлений.">
    <B24Button label="Изменить профиль" />

    <template #body>
      <B24Form :id="formId" :state="state" @submit="open = false">
        <B24FormField label="Email" name="email" required>
          <B24Input v-model="state.email" type="email" placeholder="you@example.com" required />
        </B24FormField>
      </B24Form>
    </template>
    <template #footer>
      <B24Button :form="formId" label="Сохранить изменения" color="air-primary" type="submit" />
    </template>
  </B24Modal>
</template>
