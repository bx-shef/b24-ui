<script setup lang="ts">
import type { SelectItem } from '@bxshefby/b24ui-nuxt'

const items = ref([
  {
    label: 'Настройки CRM',
    value: 'settings',
    color: 'air-primary',
    icon: 'i-bx24-main-settings'
  },
  {
    label: 'Реквизиты моей компании',
    value: 'my_company_details',
    color: 'air-primary-success',
    icon: 'i-bx24-main-my-plan'
  },
  {
    label: 'В работе',
    value: 'in_progress'
  },
  {
    label: 'Права доступа',
    value: 'access_permissions',
    color: 'air-primary-alert',
    icon: 'i-bx24-main-shield-2-defended'
  }
] satisfies SelectItem[])

const value = ref(items.value[0]?.value)

const icon = computed(() => items.value.find(item => item.value === value.value)?.icon)
</script>

<template>
  <B24Select v-model="value" :icon="icon" :items="items" value-key="value" class="w-48" />
</template>
