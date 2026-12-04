<script setup lang="ts">
import { CalendarDate } from '@internationalized/date'

const inputDate = useTemplateRef('inputDate')

const modelValue = shallowRef(new CalendarDate(2022, 1, 10))
</script>

<template>
  <B24InputDate ref="inputDate" v-model="modelValue">
    <template #trailing>
      <B24Popover :reference="inputDate?.inputsRef[3]?.$el">
        <B24Button
          color="air-tertiary-no-accent"
          size="sm"
          icon="i-bx24-outline-calendar"
          aria-label="Выберите дату"
          class="px-0"
        />

        <template #content>
          <B24Calendar v-model="modelValue" class="p-2" />
        </template>
      </B24Popover>
    </template>
  </B24InputDate>
</template>
