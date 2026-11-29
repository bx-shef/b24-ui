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

const stepper = useTemplateRef('stepper')
</script>

<template>
  <div class="w-full">
    <B24Stepper ref="stepper" :items="items">
      <template #content="{ item }">
        <Placeholder class="h-[200px]">
          {{ item.title }}
        </Placeholder>
      </template>
    </B24Stepper>

    <div class="flex gap-2 justify-between mt-4">
      <B24Button
        :disabled="!stepper?.hasPrev"
        label="Назад"
        @click="stepper?.prev()"
      >
        <template #leading>
          <B24Icon name="i-bx24-outline-arrow-left-l" class="text-(--ui-btn-color) size-(--ui-btn-icon-size)" />
        </template>
      </B24Button>

      <B24Button
        :disabled="!stepper?.hasNext"
        label="Далее"
        @click="stepper?.next()"
      >
        <template #trailing>
          <B24Icon name="i-bx24-outline-arrow-right-l" class="text-(--ui-btn-color) size-(--ui-btn-icon-size)" />
        </template>
      </B24Button>
    </div>
  </div>
</template>
