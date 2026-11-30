<script setup lang="ts">
import theme from '#build/b24ui/pricing-plan'

const variants = Object.keys(theme.variants.variant)
const orientations = Object.keys(theme.variants.orientation)

const attrs = reactive({
  variant: [theme.defaultVariants.variant]
})

const orientation = ref('vertical' as keyof typeof theme.variants.orientation)
const highlight = ref(false)
</script>

<template>
  <PlaygroundPage>
    <template #controls>
      <B24Select
        v-model="attrs.variant"
        class="w-32"
        :items="variants"
        multiple
        placeholder="Variant"
        size="xs"
      />
      <B24Select v-model="orientation" class="w-44" :items="orientations" placeholder="Orientation" size="xs" />
      <B24Switch v-model="highlight" label="Highlight" size="xs" />
    </template>

    <Matrix v-slot="props" :attrs="attrs" class="gap-4" :class="orientation === 'horizontal' ? 'flex-col' : ''">
      <B24PricingPlan
        title="Базовый"
        description="Для небольшой команды, которая только начинает."
        price="249 BYN"
        discount="199 BYN"
        billing-period="с НДС"
        billing-cycle="/мес."
        badge="Популярный"
        terms="14 дней бесплатно"
        tagline="Платите один раз — пользуетесь всегда"
        :features="[
          'До 5 сотрудников',
          'Задачи и проекты',
          'CRM и воронки продаж',
          'Поддержка по почте'
        ]"
        :button="{
          label: 'Купить'
        }"
        :orientation="orientation"
        :highlight="highlight"
        v-bind="props"
        class="data-[orientation=vertical]:w-96"
      />
    </Matrix>
  </PlaygroundPage>
</template>
