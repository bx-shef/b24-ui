---
title: AuthForm
description: 'Готовая форма входа, регистрации или сброса пароля: поля, кнопки сервисов и отправка.'
category: page
keywords:
  - форма входа
  - авторизация
  - регистрация
  - сброс пароля
  - login
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/AuthForm.vue
  - label: Nuxt UI
    iconName: NuxtIcon
    to: https://ui.nuxt.com/docs/components/auth-form
---

## Использование {#usage}

Компонент AuthForm собран на [Form](/docs/components/form/): форма входа для внешнего приложения или личного кабинета. Её кладут прямо на страницу или в [PageCard](/docs/components/page-card/).

::component-example
---
name: 'auth-form-example'
collapse: true
---
::

### Поля {#fields}

Форма строится по пропсу `fields`, состояние она хранит сама.

Пропс `fields` — массив объектов со свойствами:

- `name: string`{lang="ts-type"}
- `type: 'checkbox' | 'select' | 'otp' | 'InputHTMLAttributes['type']'`{lang="ts-type"}

Свойство `type` выбирает поле и его пропсы: `checkbox` — пропсы [Checkbox](/docs/components/checkbox/#props), `select` — [SelectMenu](/docs/components/select-menu/#props), `otp` — [PinInput](/docs/components/pin-input/#props), остальные типы — [Input](/docs/components/input/#props).

Каждому полю можно передать и любой пропс [FormField](/docs/components/form-field/#props).

::component-code
---
prettier: true
ignore:
  - fields
  - class
external:
  - fields
externalTypes:
  - AuthFormField[]
props:
  fields:
    - name: 'email'
      type: 'email'
      label: 'Эл. почта'
      placeholder: 'Введите эл. почту'
      required: true
    - name: 'password'
      type: 'password'
      label: 'Пароль'
      placeholder: 'Введите пароль'
      required: true
    - name: 'city'
      type: 'select'
      label: 'Город'
      placeholder: 'Выберите город'
      items:
        - label: 'Минск'
          value: 'minsk'
        - label: 'Москва'
          value: 'moscow'
        - label: 'Алматы'
          value: 'almaty'
        - label: 'Ташкент'
          value: 'tashkent'
    - name: 'otp'
      type: 'otp'
      label: 'Код из СМС'
      length: 6
      placeholder: '○'
    - name: 'remember'
      type: 'checkbox'
      label: 'Запомнить меня'
      description: 'Вход сохранится на 30 дней.'
  class: 'max-w-sm'
---
::

### Заголовок {#title}

Пропс `title` задаёт заголовок формы.

::component-code
---
prettier: true
ignore:
  - fields
  - class
external:
  - fields
externalTypes:
  - AuthFormField[]
props:
  title: 'Вход'
  fields:
    - name: 'email'
      type: text
      label: 'Эл. почта'
    - name: 'password'
      type: 'password'
      label: 'Пароль'
  class: 'max-w-md'
---
::

::tip
Заголовок по умолчанию отрисовывается как `div`. Чтобы сделать его заголовком, передайте в пропс `as` объект, например `:as="{ title: 'h3' }"`{lang="ts-type"}. Корневой элемент задаётся так же: `:as="{ root: 'section', title: 'h3' }"`{lang="ts-type"}.
::

### Описание {#description}

Пропс `description` задаёт пояснение под заголовком.

::component-code
---
prettier: true
ignore:
  - fields
  - title
  - class
external:
  - fields
externalTypes:
  - AuthFormField[]
props:
  title: 'Вход'
  description: 'Введите данные, чтобы войти в аккаунт.'
  fields:
    - name: 'email'
      type: text
      label: 'Эл. почта'
    - name: 'password'
      type: 'password'
      label: 'Пароль'
  class: 'max-w-md'
---
::

### Иконка {#icon}

Пропс `icon` задаёт иконку над заголовком.

::component-code
---
prettier: true
ignore:
  - fields
  - title
  - description
  - class
external:
  - fields
externalTypes:
  - AuthFormField[]
props:
  title: 'Вход'
  description: 'Введите данные, чтобы войти в аккаунт.'
  icon: 'i-bx24-outline-person'
  fields:
    - name: 'email'
      type: text
      label: 'Эл. почта'
    - name: 'password'
      type: 'password'
      label: 'Пароль'
  class: 'max-w-md'
---
::

### Сервисы входа {#providers}

Пропс `providers` добавляет кнопки входа через сервисы. Каждой кнопке можно передать любой пропс [Button](/docs/components/button/): `color`, `to` и другие.

::component-code
---
prettier: true
ignore:
  - fields
  - title
  - description
  - icon
  - providers
  - class
external:
  - providers
  - fields
externalTypes:
  - ButtonProps[]
  - AuthFormField[]
props:
  title: 'Вход'
  description: 'Введите данные, чтобы войти в аккаунт.'
  icon: 'i-bx24-outline-person'
  providers:
    - label: 'Битрикс24'
      icon: 'i-bx24-common-service-bitrix24'
    - label: 'Яндекс'
      icon: 'i-bx24-common-service-yandex'
  fields:
    - name: 'email'
      type: text
      label: 'Эл. почта'
    - name: 'password'
      type: 'password'
      label: 'Пароль'
  class: 'max-w-md'
---
::

### Разделитель {#separator}

Пропс `separator` меняет [Separator](/docs/components/separator/) между кнопками сервисов и полями. По умолчанию — подпись из локали (`или` в русской).

::component-code
---
prettier: true
ignore:
  - fields
  - title
  - description
  - icon
  - providers
  - class
external:
  - providers
  - fields
externalTypes:
  - ButtonProps[]
  - AuthFormField[]
props:
  title: 'Вход'
  description: 'Введите данные, чтобы войти в аккаунт.'
  icon: 'i-bx24-outline-person'
  providers:
    - label: 'Битрикс24'
      icon: 'i-bx24-common-service-bitrix24'
    - label: 'Яндекс'
      icon: 'i-bx24-common-service-yandex'
  fields:
    - name: 'email'
      type: text
      label: 'Эл. почта'
    - name: 'password'
      type: 'password'
      label: 'Пароль'
  class: 'max-w-md'
  separator: 'Или по почте'
---
::

Разделителю можно передать любой пропс [Separator](/docs/components/separator/#props).

::component-code
---
prettier: true
ignore:
  - fields
  - title
  - description
  - icon
  - providers
  - class
external:
  - providers
  - fields
externalTypes:
  - ButtonProps[]
  - AuthFormField[]
props:
  title: 'Вход'
  description: 'Введите данные, чтобы войти в аккаунт.'
  icon: 'i-bx24-outline-person'
  providers:
    - label: 'Битрикс24'
      icon: 'i-bx24-common-service-bitrix24'
    - label: 'Яндекс'
      icon: 'i-bx24-common-service-yandex'
  fields:
    - name: 'email'
      type: text
      label: 'Эл. почта'
    - name: 'password'
      type: 'password'
      label: 'Пароль'
  class: 'max-w-md'
  separator:
    icon: 'i-bx24-outline-person'
---
::

### Кнопка отправки {#submit}

Пропс `submit` меняет кнопку отправки формы. Ей можно передать любой пропс [Button](/docs/components/button/), кроме ссылочных: `color`, `size` и другие.

::component-code
---
prettier: true
ignore:
  - fields
  - title
  - description
  - icon
  - providers
  - submit.label
  - submit.color
  - class
external:
  - fields
externalTypes:
  - AuthFormField[]
props:
  title: 'Вход'
  description: 'Введите данные, чтобы войти в аккаунт.'
  icon: 'i-bx24-outline-person'
  fields:
    - name: 'email'
      type: text
      label: 'Эл. почта'
    - name: 'password'
      type: 'password'
      label: 'Пароль'
  class: 'max-w-md'
  submit:
    label: 'Войти'
    color: 'air-primary-success'
---
::

## Примеры {#examples}

### На странице {#within-a-page}

Оберните `AuthForm` в [PageCard](/docs/components/page-card/), чтобы показать её, например, на странице `login.vue`.

::component-example
---
name: 'auth-form-page-example'
collapse: true
---
::

## API

### Пропсы {#props}

:component-props

::callout{icon="i-bx24-outline-info-circle" to="https://developer.mozilla.org/ru/docs/Web/HTML/Element/form#attributes" target="_blank"}
Компонент принимает и все атрибуты HTML-элемента `<form>`.
::

### Слоты {#slots}

:component-slots

### События {#emits}

:component-emits

### Доступ через ref {#expose}

Типизированный экземпляр компонента (с `formRef` и `state`) доступен через [`useTemplateRef`](https://vuejs.org/api/composition-api-helpers.html#usetemplateref). Например, в отдельной форме сброса пароля:

```vue
<script setup lang="ts">
const authForm = useTemplateRef('authForm')
</script>

<template>
  <B24AuthForm ref="authForm" />
</template>
```

Доступны свойства:

| Имя | Тип |
| ---- | ---- |
| `formRef`{lang="ts-type"} | `Ref<HTMLFormElement \| null>`{lang="ts-type"} |
| `state`{lang="ts-type"} | `Reactive<FormStateType>`{lang="ts-type"} |

## Тема {#theme}

:component-theme
