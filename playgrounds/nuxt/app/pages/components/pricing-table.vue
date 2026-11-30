<script setup lang="ts">
const tiers = [
  {
    id: 'basic',
    title: 'Базовый',
    price: '249 BYN',
    description: 'Для небольшой команды.',
    billingCycle: '/мес.',
    button: { label: 'Купить', color: 'air-secondary-accent' as const }
  },
  {
    id: 'standard',
    title: 'Стандартный',
    price: '499 BYN',
    description: 'Для растущего отдела продаж.',
    billingCycle: '/мес.',
    button: { label: 'Купить' },
    highlight: true
  },
  {
    id: 'enterprise',
    title: 'Энтерпрайз',
    price: 'По запросу',
    description: 'Для крупной компании.',
    button: { label: 'Связаться с отделом продаж', color: 'air-tertiary' as const }
  }
]

const sections = [
  {
    id: 'features',
    title: 'Возможности',
    features: [
      {
        id: 'users',
        title: 'Сотрудников',
        tiers: { basic: '5', standard: '50', enterprise: 'Без ограничений' }
      },
      {
        id: 'crm',
        title: 'CRM',
        tiers: { basic: true, standard: true, enterprise: true }
      }
    ]
  },
  {
    id: 'security',
    title: 'Безопасность',
    features: [
      {
        id: 'sso',
        title: 'Единый вход (SSO)',
        tiers: { basic: false, standard: true, enterprise: true }
      }
    ]
  }
]
</script>

<template>
  <PlaygroundPage>
    <B24PricingTable :tiers="tiers" :sections="sections" />
  </PlaygroundPage>
</template>
