<script setup lang="ts">
const { data: countries, status, execute } = await useLazyFetch<{
  name: string
  code: string
  emoji: string
}[]>('/api/countries.json', {
  key: 'api-countries',
  immediate: false
})

function onOpen() {
  if (!countries.value?.length) {
    execute()
  }
}
</script>

<template>
  <B24SelectMenu
    :items="countries"
    :loading="status === 'pending'"
    label-key="name"
    :search-input="{ icon: 'i-bx24-crm-crm-search' }"
    placeholder="Выберите страну"
    class="w-48"
    @update:open="onOpen"
  >
    <template #leading="{ modelValue, b24ui }">
      <span v-if="modelValue" class="size-6.5 text-center">
        {{ modelValue?.emoji }}
      </span>
      <B24Icon v-else name="i-bx24-main-earth" :class="b24ui.leadingIcon()" />
    </template>
    <template #item-leading="{ item }">
      <span class="size-6.5 text-center">
        {{ item.emoji }}
      </span>
    </template>
  </B24SelectMenu>
</template>
