<script setup lang="ts">
import type { FooterColumn } from '@bxshefby/b24ui-nuxt'

const columns: FooterColumn[] = [
  {
    label: 'Сообщество',
    children: [
      {
        label: 'Bitrix24 на GitHub',
        to: 'https://github.com/bitrix24',
        icon: 'i-bx24-social-github',
        target: '_blank'
      }
    ]
  },
  {
    label: 'Решения',
    children: [
      {
        label: 'Bitrix24 JsSdk',
        to: 'https://bitrix24.github.io/b24jssdk/',
        target: '_blank'
      },
      {
        label: 'Иконки Bitrix24',
        to: 'https://bitrix24.github.io/b24icons/',
        target: '_blank'
      },
      {
        label: 'Bitrix24 UI',
        to: 'https://b24-ui.bx-shef.by/',
        target: '_blank'
      }
    ]
  }
]
</script>

<template>
  <B24FooterColumns :columns="columns">
    <template #right>
      <B24FormField name="email" label="Подписаться на нашу рассылку" size="lg">
        <B24FieldGroup size="lg" class="w-full">
          <B24Input type="email" class="min-w-0 flex-1" />
          <B24Button type="submit" label="Подписаться" />
        </B24FieldGroup>
      </B24FormField>
    </template>
  </B24FooterColumns>
</template>
