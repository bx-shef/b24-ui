# Формы входа

Вход, регистрация, восстановление пароля.

## B24AuthForm (рекомендуется)

`B24AuthForm` — готовая форма: поля, кнопки входа через сервисы, валидация и отправка, без ручной связки `B24Form` + `B24FormField`. Оберните её в `B24PageCard`.

```vue [pages/login.vue]
<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent, AuthFormField } from '@bxshefby/b24ui-nuxt'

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
  label: 'Bitrix24',
  icon: 'i-bx24-common-service-bitrix24',
  onClick: () => navigateTo('/auth/bitrix24', { external: true })
}]

const schema = z.object({
  email: z.email('Неверный адрес почты'),
  password: z.string('Введите пароль').min(8, 'Не короче 8 символов')
})

type Schema = z.output<typeof schema>

function onSubmit(payload: FormSubmitEvent<Schema>) {
  // payload.data — проверенные поля
}
</script>

<template>
  <div class="flex min-h-dvh items-center justify-center p-4">
    <B24PageCard class="w-full max-w-md">
      <B24AuthForm
        :schema="schema"
        :fields="fields"
        :providers="providers"
        title="С возвращением!"
        icon="i-bx24-outline-lock-l"
        @submit="onSubmit"
      >
        <template #description>
          Нет аккаунта? <B24Link to="/signup" class="text-label font-medium">Зарегистрируйтесь</B24Link>.
        </template>
        <template #password-hint>
          <B24Link to="/forgot-password" class="text-label font-medium" tabindex="-1">Забыли пароль?</B24Link>
        </template>
        <template #validation>
          <B24Alert v-if="authError" color="air-primary-alert" icon="i-bx24-outline-info-circle" title="Не удалось войти" />
        </template>
      </B24AuthForm>
    </B24PageCard>
  </div>
</template>
```

### Пропсы B24AuthForm

| Пропс | Зачем |
|---|---|
| `title`, `description`, `icon` | Шапка формы |
| `fields` | `AuthFormField[]` — у поля `name`, `type`, `label`, `placeholder`, `required` |
| `providers` | `ButtonProps[]` — кнопки входа через сервисы над полями |
| `schema` | Схема Zod/Valibot для валидации |
| `submit` | Кнопка отправки: `{ label: 'Войти', block: true }` |
| `separator` | Текст между сервисами и полями |
| `loading`, `loadingAuto` | Состояние загрузки кнопки отправки |

### Слоты B24AuthForm

| Слот | Зачем |
|---|---|
| `#description` | Своё описание (например, ссылка на регистрацию) |
| `#password-hint` | Ссылка «Забыли пароль?» у поля пароля |
| `#validation` | Своё сообщение об ошибке (`B24Alert`) |
| `#footer` | Условия использования, ссылка на регистрацию |
| `#<поле>-field` | Своя отрисовка одного поля |

## Своя раскладка

Если `B24AuthForm` не подходит — `B24Card` + `B24Form` + `B24FormField` (подробно — [forms](../guidelines/forms.md)).

```vue [pages/login.vue]
<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent } from '@bxshefby/b24ui-nuxt'

const schema = z.object({
  email: z.email('Неверный адрес почты'),
  password: z.string().min(1, 'Введите пароль')
})

type Schema = z.output<typeof schema>
const state = reactive<Partial<Schema>>({ email: '', password: '' })

async function onSubmit(event: FormSubmitEvent<Schema>) {
  // event.data — проверенные поля
}
</script>

<template>
  <div class="flex min-h-dvh items-center justify-center p-4">
    <B24Card class="w-full max-w-sm">
      <template #header>
        <div class="text-center">
          <h1 class="text-xl font-semibold text-label">С возвращением</h1>
          <p class="mt-1 text-sm text-description">Войдите в аккаунт</p>
        </div>
      </template>

      <B24Form :schema="schema" :state="state" class="space-y-4" @submit="onSubmit">
        <B24FormField name="email" label="Эл. почта">
          <B24Input v-model="state.email" type="email" placeholder="you@example.com" />
        </B24FormField>

        <B24FormField name="password" label="Пароль">
          <template #hint>
            <B24Link to="/forgot-password" class="text-sm text-label">Забыли пароль?</B24Link>
          </template>
          <B24Input v-model="state.password" type="password" />
        </B24FormField>

        <B24Button type="submit" label="Войти" color="air-primary" block />
      </B24Form>
    </B24Card>
  </div>
</template>
```

## Советы

- Для обычной страницы входа — `B24AuthForm` в `B24PageCard`: раскладка, сервисы, валидация и отправка уже есть.
- `import * as z from 'zod'` и `z.email()` (синтаксис Zod 4).
- Типизируйте обработчик: `onSubmit(event: FormSubmitEvent<Schema>)`, данные — `event.data`.
- Центрируйте форму: `flex min-h-dvh items-center justify-center`.
- «Забыли пароль?» — слот `#password-hint` у `B24AuthForm` или `#hint` у `B24FormField`.
- Приложение внутри Bitrix24 обычно не нуждается во входе: пользователя даёт портал (JS SDK). Форма входа нужна сайтам и внешним кабинетам.
