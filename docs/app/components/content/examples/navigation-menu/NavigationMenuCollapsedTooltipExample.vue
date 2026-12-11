<script setup lang="ts">
import type { NavigationMenuItem, NavigationMenuProps } from '@bxshefby/b24ui-nuxt'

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
  },
  {
    label: 'Ресурсы',
    icon: 'i-bx24-social-github',
    to: 'https://github.com/bx-shef/b24-ui',
    target: '_blank',
    tooltip: {
      text: 'Открыть на GitHub',
      kbds: ['meta', 'G']
    }
  }
]

const orientation = ref<NavigationMenuProps['orientation']>('vertical')
const idCollapsed = ref(true)
const isTooltip = ref(true)
</script>

<template>
  <div class="flex flex-col items-center gap-[4px]">
    <div class="flex flex-row flex-wrap items-center justify-center gap-[4px]">
      <B24Select v-model="orientation" aria-label="Ориентация меню" :items="['horizontal', 'vertical']" class="min-w-[175px]" />
      <B24Switch v-model="idCollapsed" label="collapsed" />
      <B24Switch v-model="isTooltip" label="tooltip" />
    </div>
    <B24Separator class="my-[4px]" />
    <B24NavigationMenu
      :orientation="orientation"
      :collapsed="idCollapsed"
      :tooltip="isTooltip"
      :items="items"
      class="data-[collapsed=true]:w-[50px]"
    />
  </div>
</template>
