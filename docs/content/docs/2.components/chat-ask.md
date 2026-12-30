---
title: ChatAsk
description: 'Уточняющие вопросы в чате с выбором вариантов, своим ответом и сроком действия.'
navigation.badge: Soon
category: chat
keywords: [вопрос, ответ, уточнение, ask_user, addToolOutput]
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/ChatAsk.vue
---

## Использование {#usage}

Поместите `ChatAsk` в сообщение помощника, когда для продолжения работы нужен ответ пользователя. Передайте в `request-id` стабильный идентификатор вызова инструмента. При смене идентификатора компонент очистит ввод и разрешит новый ответ.

Для каждого вопроса задайте текст `question` и варианты `options` с уникальными непустыми подписями `label`. У варианта может быть пояснение `description`. По умолчанию доступен один вариант. Для нескольких включите `multiSelect`. Карточки используют [RadioGroup](/docs/components/radio-group/) и [CheckboxGroup](/docs/components/checkbox-group/).

Выберите «Свой вариант», чтобы ввести до 500 символов. При множественном выборе текст дополнит отмеченные варианты. Вопрос без вариантов сразу показывает поле ввода. Для закрытого списка задайте `allowCustom: false` и передайте хотя бы один вариант. Отправка доступна, когда заполнены все вопросы. Пропуск относится ко всему вызову. Отключить его можно через `:skippable="false"`.

::component-example
---
name: 'chat-ask-example'
collapse: true
---
::

## Срок и история {#history}

Передайте в `expires-at` абсолютное время окончания в миллисекундах Unix. Сохраните его вместе с вопросами при первом получении. При восстановлении истории используйте то же значение. После истечения срока компонент блокирует ответ и пропуск. Сервер также должен проверить срок, идентификатор вызова и допустимые варианты.

Событие `submit` передаёт один результат. Массив `answers` сохраняет порядок вопросов, а `selected` содержит подписи отмеченных вариантов. Собственный ответ попадает в `custom`. При пропуске результат равен `{ decision: 'no', answers: [] }`. Передайте сохранённый результат в `output`, чтобы показать его после перезагрузки даже при истёкшем сроке. Для повтора после сетевой ошибки приложение может повторно отправить сохранённый результат.

## Связь с AI SDK {#tool-output}

В примере выше ответ хранится локально. В приложении с AI SDK передавайте его в `addToolOutput` экземпляра чата. Ниже `part` — проверенная часть сообщения для инструмента `ask_user`. До получения полного ввода дождитесь состояния `input-available`. Для истории используйте `output-available`. До отображения проверьте структуру `part.input` и сохранённого `part.output`. Для одного `request-id` сохраняйте состав и порядок вопросов. При повторном монтировании приложение должно исключать повторную обработку одного вызова по `toolCallId`.

В AI SDK 7 метод `addToolOutput` сохраняет результат в истории. Чтобы автоматически продолжить ответ после получения всех результатов, при создании чата задайте `sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls` с функцией из пакета `ai`. Сетевой запрос и обработка ошибок остаются в приложении.

```vue
<template>
  <B24ChatAsk
    v-if="part.state === 'input-available' || part.state === 'output-available'"
    :request-id="part.toolCallId"
    :questions="part.input.questions"
    :expires-at="part.input.expiresAt"
    :output="part.output"
    :disabled="chat.status === 'streaming'"
    @submit="output => chat.addToolOutput({ tool: 'ask_user', toolCallId: part.toolCallId, output })"
  />
</template>
```

## API

### Пропсы {#props}

:component-props

### События {#emits}

:component-emits

## Тема {#theme}

:component-theme
