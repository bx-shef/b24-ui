<script setup lang="ts">
import type { StepperItem } from '@bxshefby/b24ui-nuxt'

const items: StepperItem[] = [
  {
    title: 'Адрес',
    description: 'Укажите свой адрес',
    icon: 'i-bx24-outline-location'
  }, {
    title: 'Доставка',
    description: 'Выберите предпочтительный способ доставки',
    icon: 'i-bx24-outline-delivery'
  }, {
    title: 'Оформление заказа',
    description: 'Подтвердите заказ'
  }
]
</script>

<template>
  <B24Stepper ref="stepper" :items="items" class="w-full">
    <template #content="{ item }">
      <Placeholder class="h-[200px]">
        Это шаг «{{ item?.title }}».
      </Placeholder>
    </template>
  </B24Stepper>
</template>
