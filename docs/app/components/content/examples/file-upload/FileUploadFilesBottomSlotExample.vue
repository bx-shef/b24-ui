<script setup lang="ts">
const value = ref<File[]>([])
</script>

<template>
  <B24FileUpload
    v-model="value"
    icon="i-bx24-outline-image"
    label="Перетащите изображения сюда"
    description="SVG, PNG, JPG или GIF (не более 2 МБ)"
    layout="list"
    multiple
    :interactive="false"
    class="w-96 min-h-48"
  >
    <template #actions="{ open }">
      <B24Button
        label="Выберите изображения"
        icon="i-bx24-outline-upload"
        color="air-selection"
        @click="open()"
      />
    </template>

    <template #files-bottom="{ removeFile, files }">
      <B24Button
        v-if="files?.length"
        label="Удалить все файлы"
        color="air-primary-alert"
        @click="removeFile()"
      />
    </template>
  </B24FileUpload>
</template>
