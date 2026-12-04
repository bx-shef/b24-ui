<script setup lang="ts">
const groups = [
  {
    id: 'settings',
    items: [
      {
        label: 'Профиль',
        icon: 'i-bx24-outline-user-mask',
        kbds: ['meta', 'P']
      },
      {
        label: 'Оплата',
        icon: 'i-bx24-main-credit-debit-card',
        kbds: ['meta', 'B'],
        slot: 'billing' as const
      },
      {
        label: 'Уведомления',
        icon: 'i-bx24-outline-notification'
      },
      {
        label: 'Безопасность',
        icon: 'i-bx24-outline-lock-l'
      }
    ]
  },
  {
    id: 'users',
    label: 'Пользователи',
    slot: 'users' as const,
    items: [
      {
        label: 'Имя ассистента',
        suffix: 'assistant',
        to: 'https://github.com/bitrix24',
        avatarSrc: '/b24ui/avatar/assistant.png',
        target: '_blank'
      },
      {
        label: 'Bitrix24',
        suffix: 'bitrix24',
        to: 'https://github.com/bitrix24',
        avatarSrc: 'https://github.com/bitrix24.png',
        target: '_blank'
      },
      {
        label: 'Имя сотрудника',
        suffix: 'employee',
        to: 'https://github.com/bitrix24',
        avatarSrc: '/b24ui/avatar/employee.png',
        target: '_blank'
      }
    ]
  }
]
</script>

<template>
  <B24CommandPalette :groups="groups" class="flex-1 h-80">
    <template #users-leading="{ item }">
      <B24Avatar :src="item?.avatarSrc" size="2xs" loading="lazy" />
    </template>

    <template #billing-label="{ item }">
      <span class="font-(--ui-font-weight-medium) text-(--ui-color-accent-main-primary)">{{ item.label }}</span>

      <B24Badge size="sm">
        Скидка 50%
      </B24Badge>
    </template>
  </B24CommandPalette>
</template>
