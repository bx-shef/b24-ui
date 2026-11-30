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
  <B24PricingTable :tiers="tiers" :sections="sections">
    <!-- Название одного тарифа -->
    <template #standard-title="{ tier }">
      <div class="flex items-center gap-2">
        <B24Icon name="i-bx24-main-crown-1" class="size-4 text-(--ui-color-accent-main-warning)" />
        {{ tier.title }}
      </div>
    </template>

    <!-- Заголовок одного раздела -->
    <template #section-security-title="{ section }">
      <div class="flex items-center gap-2">
        <B24Icon name="i-bx24-main-shield-2-checked" class="size-4 text-(--ui-color-accent-main-success)" />
        <span class="font-(--ui-font-weight-semi-bold) text-(--ui-color-accent-main-success)">{{ section.title }}</span>
      </div>
    </template>

    <!-- Значение одной возможности -->
    <template #feature-users-value="{ feature, tier }">
      <template v-if="feature.tiers?.[tier.id]">
        <B24Badge :label="String(feature.tiers[tier.id])" color="air-secondary" />
      </template>
      <B24Icon v-else name="i-bx24-outline-cross-m" class="size-4 text-(--ui-color-design-plain-na-content-secondary)" />
    </template>
  </B24PricingTable>
</template>
