<script setup lang="ts">
import { computed, ref } from 'vue'

const stages = [
  { label: 'Открыли страницу', value: 240 },
  { label: 'Начали регистрацию', value: 180 },
  { label: 'Подтвердили адрес электронной почты и заполнили профиль', value: 90 },
  { label: 'Создали первый проект', value: 36 },
  { label: 'Пригласили коллег', value: 0 }
]
const empty = ref(false)
const rows = computed(() => stages.map(stage => ({ ...stage, value: empty.value ? 0 : stage.value })))
const percent = new Intl.NumberFormat('ru-RU', { style: 'percent', maximumFractionDigits: 1 })

function rate(value: number, base: number) {
  return base > 0 ? percent.format(value / base) : '—'
}
</script>

<template>
  <figure class="grid min-w-0 w-full max-w-lg gap-4 rounded-xl border border-default bg-default p-4 text-sm text-label">
    <figcaption class="text-base font-semibold">
      Воронка регистрации
    </figcaption>
    <B24BarList
      as="ol"
      :items="rows"
      :max="rows[0]!.value || 1"
      :b24ui="{ label: 'min-w-0 whitespace-normal wrap-anywhere' }"
    >
      <template #label="{ item, index }">
        <span class="block whitespace-normal wrap-anywhere">{{ item.label }}</span>
        <span v-if="index" class="block whitespace-normal text-sm text-description tabular-nums">
          {{ rate(item.value, rows[index - 1]!.value) }} от предыдущего этапа ·
          {{ rate(item.value, rows[0]!.value) }} от начала
        </span>
      </template>
    </B24BarList>
    <p role="status" class="text-description">
      {{ empty ? 'Нет посещений. Прочерк означает, что долю нельзя вычислить.' : 'За неделю страницу открыли 240 человек. Первый проект создали 36 из них.' }}
    </p>
    <B24Button
      class="min-h-11 justify-self-start"
      color="air-secondary-no-accent"
      :label="empty ? 'Вернуть данные' : 'Показать нулевые значения'"
      @click="empty = !empty"
    />
  </figure>
</template>
