<script setup lang="ts">
const value = ref<File[]>([])
</script>

<template>
  <B24FileUpload
    v-model="value"
    icon="i-bx24-outline-image"
    label="Перетащите изображения сюда"
    description="SVG, PNG, JPG или GIF (не более 2 МБ)"
    layout="grid"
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

    <template #files-top="{ open, files }">
      <div v-if="files?.length" class="mb-2 flex items-center justify-between">
        <p class="font-(--ui-font-weight-bold)">
          Files ({{ files?.length }})
        </p>

        <B24Button
          label="Добавить ещё"
          color="air-selection"
          class="-my-2"
          @click="open()"
        />
      </div>
    </template>
  </B24FileUpload>
</template>
