<script setup lang="ts">
import type { NavigationMenuItem } from '@bxshefby/b24ui-nuxt'

const items: NavigationMenuItem[] = [
  {
    label: 'Воронка продаж',
    icon: 'i-bx24-actions-connection',
    children: [
      {
        label: 'Привлечение лидов',
        description: 'Первичный контакт с потенциальными клиентами'
      },
      {
        label: 'Квалификация лидов',
        description: 'Оценка потенциала клиента'
      },
      {
        label: 'Переговоры',
        description: 'Обсуждение условий сделки',
        icon: 'i-bx24-main-microphone-on'
      }
    ]
  },
  {
    label: 'Аналитика продаж',
    icon: 'i-bx24-crm-crm-map',
    badge: '+3',
    children: [
      {
        label: 'Отчёты по продажам',
        icon: 'i-bx24-crm-crm-map',
        active: true,
        badge: 1
      },
      {
        label: 'Ключевые показатели',
        icon: 'i-bx24-editor-settings-5',
        badge: {
          label: 2,
          color: 'air-primary-copilot' as const
        }
      },
      {
        label: 'Интеграция с CRM'
      }
    ]
  },
  {
    label: 'Ресурсы',
    icon: 'i-bx24-main-info-1',
    children: [
      {
        label: 'Поддержка',
        icon: 'i-bx24-main-info-1',
        disabled: true,
        to: 'https://helpdesk.bitrix24.com/',
        target: '_blank'
      },
      {
        label: 'Интеграция с REST API'
      }
    ]
  }
]

const isCollapsed = ref(true)
const isPopover = ref(true)
</script>

<template>
  <div class="flex flex-col items-center gap-[4px]">
    <div class="flex flex-row flex-wrap items-center justify-center gap-[4px]">
      <B24Switch v-model="isCollapsed" label="collapsed" />
      <B24Switch v-model="isPopover" label="popover" />
    </div>
    <B24Separator class="my-[4px]" />
    <B24NavigationMenu
      orientation="vertical"
      :collapsed="isCollapsed"
      :popover="isPopover"
      :items="items"
      class="data-[collapsed=true]:w-[50px]"
    />
  </div>
</template>
