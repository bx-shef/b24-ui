---
title: ChatApproval
description: 'Подтверждение одного действия или пакета с точными параметрами, прогрессом и результатом каждого шага.'
navigation.badge: Soon
category: chat
keywords: [подтверждение, пакет, инструменты, addToolApprovalResponse]
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/ChatApproval.vue
---

## Использование {#usage}

Разместите `ChatApproval` в сообщении помощника перед выполнением инструмента. Передайте в `actions` одно действие или от 2 до 50 действий. Решение пользователя относится ко всему пакету. Для независимых решений создайте отдельные запросы.

Каждому действию нужны уникальный `id`, заголовок `title` с идентификатором объекта и непустой список `fields`. Передавайте точные значения строками, включая единицы измерения, нули и часовой пояс. Для изменения укажите `label`, `before` и `after`, для нового параметра достаточно `label` и `after`. Явно подпишите удаление значения. Не передавайте секреты.

В примере подтвердите перенос доставки, затем нажмите «Показать результаты». Один заказ уже отправлен, поэтому его дата останется прежней. Данные синтетические.

::component-example
---
name: 'chat-approval-example'
collapse: true
---
::

## Состояние и срок {#state}

Передавайте проверенный полный список сразу. Для нового набора параметров нужен новый `approval-id`. При неполных данных, повторяющихся идентификаторах или изменении параметров подтверждение недоступно. `expires-at` задаёт абсолютное время в миллисекундах Unix. Восстанавливайте его из истории без пересчёта от текущего времени.

События `approve` и `reject` передают идентификатор запроса. Компонент блокирует повторное решение. Сохраняйте `decision` (`approved` или `rejected`) в приложении для восстановления после перезагрузки. Для каждого действия обновляйте только `status` и пояснение `result`. Статусы `pending` и `running` обозначают ожидание и выполнение. Завершённые строки (`success`, `error`, `rejected`) входят в счётчик прогресса.

## Интеграция с AI SDK {#approval}

Для части сообщения в состоянии `approval-requested` используйте идентификатор `part.approval.id`. Здесь `chat` — экземпляр чата приложения, а `actions` получены из проверенного описания инструмента.

```vue
<template>
  <B24ChatApproval
    v-if="part.state === 'approval-requested'"
    :approval-id="part.approval.id"
    :actions="actions"
    :expires-at="expiresAt"
    @approve="id => chat.addToolApprovalResponse({ id, approved: true })"
    @reject="id => chat.addToolApprovalResponse({ id, approved: false })"
  />
</template>
```

В AI SDK 7 метод `addToolApprovalResponse` обновляет состояние чата. Для автоматического продолжения задайте `sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses` с функцией из пакета `ai` или отправьте решение на сервер явно. Сервер связывает идентификатор с неизменяемыми параметрами, проверяет срок и права, обеспечивает однократное исполнение и возвращает результат каждой строки. После решения покажите сохранённые данные в карточке с `decision`. Для запроса дополнительных сведений используйте [ChatAsk](/docs/components/chat-ask/).

## API

### Пропсы {#props}

:component-props

### События {#emits}

:component-emits

## Тема {#theme}

:component-theme
