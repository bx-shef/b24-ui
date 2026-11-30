<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent, AuthFormField } from '@bxshefby/b24ui-nuxt'

const toast = useToast()

const fields: AuthFormField[] = [{
  name: 'email',
  type: 'email',
  label: 'Email',
  placeholder: 'Enter your email',
  required: true,
  error: 'Invalid email'
}, {
  name: 'password',
  label: 'Password',
  type: 'password',
  placeholder: 'Enter your password',
  required: true
}, {
  name: 'remember',
  label: 'Remember me',
  type: 'checkbox'
}]

const providers = [{
  label: 'Bitrix24',
  icon: 'i-bx24-common-service-bitrix24',
  onClick: () => {
    toast.add({ title: 'Bitrix24', description: 'Login with Bitrix24' })
  }
}, {
  label: 'Yandex',
  icon: 'i-bx24-common-service-yandex',
  onClick: () => {
    toast.add({ title: 'Yandex', description: 'Login with Yandex ID' })
  }
}]

const schema = z.object({
  email: z.email('Invalid email'),
  password: z.string('Password is required').min(8, 'Must be at least 8 characters')
})

type Schema = z.output<typeof schema>

function onSubmit(payload: FormSubmitEvent<Schema>) {
  console.log('Submitted', payload)
}
</script>

<template>
  <PlaygroundPage>
    <B24Card class="shrink-0 w-full max-w-md mx-auto">
      <B24AuthForm
        :schema="schema"
        title="Login"
        description="Enter your credentials to access your account."
        icon="i-bx24-outline-person"
        :fields="fields"
        :providers="providers"
        @submit="onSubmit"
      />
    </B24Card>
  </PlaygroundPage>
</template>
