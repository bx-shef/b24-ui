<script setup lang="ts">
const open = ref(false)
const delivery = ref('now')
const toast = useToast()
const items = [
  { value: 'now', label: 'Как можно скорее', description: 'В течение 25–35 минут' },
  { value: '17:00', label: 'С 17:00 до 17:15', description: 'Подготовим заказ к 16:45' },
  { value: '18:00', label: 'С 18:00 до 18:15', description: 'Подготовим заказ к 17:45' }
]

function confirm() {
  open.value = false
  toast.add({ title: 'Время доставки выбрано', description: items.find(item => item.value === delivery.value)?.label })
}
</script>

<template>
  <B24Drawer v-model:open="open" title="Выберите время доставки" description="Подготовим заказ к выбранному времени." side="right" close>
    <B24Button label="Выбрать время доставки" color="air-primary" />

    <template #body>
      <B24RadioGroup v-model="delivery" :items="items" variant="card" aria-label="Время доставки" />
    </template>

    <template #footer>
      <B24Button label="Подтвердить" color="air-primary" @click="confirm" />
      <B24Button label="Отмена" color="air-tertiary-no-accent" @click="open = false" />
    </template>
  </B24Drawer>
</template>
