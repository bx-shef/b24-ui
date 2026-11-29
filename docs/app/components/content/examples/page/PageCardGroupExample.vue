<script setup lang="ts">
const items = [
  { value: 'callback', category: 'Коммуникации с клиентами', icon: 'i-bx24-main-telephony-handset-1', label: 'Обратный звонок', description: 'Записать номер телефона и начать обратный звонок' },
  { value: 'contacts', category: 'Коммуникации с клиентами', icon: 'i-bx24-main-mail', label: 'Контактные данные', description: 'Собрать телефон, email и имя клиента' },
  { value: 'feedback', category: 'Коммуникации с клиентами', icon: 'i-bx24-main-feedback', label: 'Обратная связь', description: 'Сбор отзывов клиентов' },
  { value: 'multi', category: 'Коммуникации с клиентами', icon: 'i-bx24-main-document-stream', label: 'Многостраничная форма', description: 'Разбивка длинной формы на несколько страниц' },
  { value: 'no-image', category: 'Продажи', icon: 'i-bx24-main-cart-with-cursor', label: 'Товары без изображений', description: 'Заказ товара без изображения' },
  { value: 'pay', category: 'Продажи', icon: 'i-bx24-main-credit-debit-card', label: 'Товары с оплатой', description: 'Оплата товара прямо из формы' },
  { value: 'small-img', category: 'Продажи', icon: 'i-bx24-main-picture', label: 'Товары с маленьким фото', description: 'Заказ товара с небольшой миниатюрой' }
]

const value = ref('contacts')
</script>

<template>
  <B24PageCardGroup v-model="value" :items="items" />
</template>
