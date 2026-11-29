<script setup lang="ts">
import { shallowRef } from 'vue'
import type { DateValue } from '@internationalized/date'

const value = shallowRef<DateValue | undefined>()
</script>

<template>
  <B24DateTimePicker v-model="value">
    <template #default="{ formatted }">
      <B24Button icon="i-bx24-main-calendar-1" color="air-secondary-accent">
        {{ formatted || 'Выберите, когда' }}
      </B24Button>
    </template>
  </B24DateTimePicker>
</template>
