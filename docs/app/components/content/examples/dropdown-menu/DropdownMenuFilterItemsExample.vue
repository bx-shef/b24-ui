<script setup lang="ts">
import type { DropdownMenuItem } from '@bxshefby/b24ui-nuxt'

const items: DropdownMenuItem[][] = [
  [
    {
      label: 'Профиль',
      icon: 'i-bx24-common-b24-user'
    }, {
      label: 'Оплата',
      icon: 'i-bx24-outline-payment'
    }, {
      label: 'Настройки',
      icon: 'i-bx24-actions-settings-3'
    }
  ],
  [
    {
      label: 'Команда',
      filter: {
        placeholder: 'Найдите участников...'
      },
      children: [
        {
          label: 'Bitrix24',
          avatar: { src: 'https://github.com/bitrix24.png', loading: 'lazy' as const }
        },
        {
          label: 'Bitrix',
          avatar: { src: 'https://github.com/bitrix-tools.png', loading: 'lazy' as const }
        }
      ]
    },
    {
      label: 'Пригласить пользователей',
      children: [
        {
          label: 'Пригласить по email'
        },
        {
          label: 'Пригласить по ссылке'
        },
        {
          label: 'Пригласить по SMS'
        },
        {
          label: 'Пригласить через WhatsApp'
        }
      ]
    },
    {
      label: 'Новая команда'
    }
  ]
]
</script>

<template>
  <B24DropdownMenu :items="items" :content="{ align: 'start' }" :b24ui="{ content: 'w-48', viewport: 'w-48' }">
    <B24Button label="Открыть" icon="i-bx24-outline-hamburger-menu" />
  </B24DropdownMenu>
</template>
