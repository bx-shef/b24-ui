<script setup lang="ts">
const toast = useToast()

function showToast() {
  const t = toast.add({
    'title': 'Uploading file...',
    'description': 'Your file is being uploaded.',
    'icon': 'i-bx24-outline-upload',
    'duration': 3000,
    'onUpdate:open': (open: boolean) => {
      if (open) {
        return
      }

      toast.update(t.id, {
        'title': 'File uploaded!',
        'description': 'Файл успешно загружен.',
        'icon': 'i-bx24-outline-check-l',
        'color': 'air-primary-success',
        'onUpdate:open': undefined
      })
    }
  })
}
</script>

<template>
  <B24Button label="Показать уведомление" @click="showToast" />
</template>
