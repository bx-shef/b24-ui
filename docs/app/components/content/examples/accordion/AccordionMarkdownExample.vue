<script setup lang="ts">
const items = [
  {
    label: 'Начало работы с Битрикс24',
    icon: 'i-bx24-outline-smart-activity',
    content: 'Битрикс24 — **онлайн-сервис** с полезными инструментами для компании: чаты и звонки, задачи и проекты, CRM и помощник на основе AI.'
  },
  {
    label: 'Основные возможности Битрикс24',
    icon: 'i-bx24-outline-feedback',
    content: '[Битрикс24](https://www.bitrix24.com/) — онлайн-сервис со всеми инструментами для работы компании и управления бизнесом.'
  },
  {
    label: 'Тарифы облачного Битрикс24',
    icon: 'i-bx24-outline-rocket',
    content: 'Битрикс24 — `онлайн-сервис` для управления бизнесом и автоматизации работы. В нём есть инструменты для компаний любого размера и отрасли. Тарифы отличаются набором инструментов и подходят для разных видов бизнеса.'
  }
]
</script>

<template>
  <B24Accordion
    type="multiple"
    :items="items"
    :unmount-on-hide="false"
    :default-value="['3']"
    :b24ui="{
      trigger: 'text-base',
      body: 'text-base text-description'
    }"
  >
    <template #body="{ item }">
      <MDC :value="item.content" unwrap="p" />
    </template>
  </B24Accordion>
</template>
