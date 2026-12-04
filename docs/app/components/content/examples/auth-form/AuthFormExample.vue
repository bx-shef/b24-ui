<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent, AuthFormField } from '@bxshefby/b24ui-nuxt'

const toast = useToast()

const fields: AuthFormField[] = [{
  name: 'email',
  type: 'email',
  label: 'Эл. почта',
  placeholder: 'Введите эл. почту',
  required: true
}, {
  name: 'password',
  label: 'Пароль',
  type: 'password',
  placeholder: 'Введите пароль',
  required: true
}, {
  name: 'remember',
  label: 'Запомнить меня',
  type: 'checkbox'
}]

const providers = [{
  label: 'Битрикс24',
  icon: 'i-bx24-common-service-bitrix24',
  onClick: () => {
    toast.add({ title: 'Битрикс24', description: 'Вход через Битрикс24' })
  }
}, {
  label: 'Яндекс',
  icon: 'i-bx24-common-service-yandex',
  onClick: () => {
    toast.add({ title: 'Яндекс', description: 'Вход через Яндекс ID' })
  }
}]

const schema = z.object({
  email: z.email('Неверный адрес почты'),
  password: z.string('Введите пароль').min(8, 'Не короче 8 символов')
})

type Schema = z.output<typeof schema>

function onSubmit(payload: FormSubmitEvent<Schema>) {
  console.log('Submitted', payload)
}
</script>

<template>
  <div class="flex flex-col items-center justify-center gap-4 p-4">
    <B24PageCard class="w-full max-w-md">
      <B24AuthForm
        :schema="schema"
        title="Вход"
        description="Введите данные, чтобы войти в аккаунт."
        icon="i-bx24-outline-person"
        :fields="fields"
        :providers="providers"
        @submit="onSubmit"
      />
    </B24PageCard>
  </div>
</template>
