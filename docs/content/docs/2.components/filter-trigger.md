---
title: FilterTrigger
description: Строка поиска с метками активных условий и кнопкой открытия фильтра.
category: form
---

## Использование {#usage}

[FilterPanel](/docs/components/filter-panel) уже содержит строку поиска. Подключите её отдельно, если приложение само показывает редактор и управляет запросами.

```ts
import B24FilterTrigger from '@bxshefby/b24ui-nuxt/components/FilterTrigger.vue'
import type { ApplySummary, FilterToken } from '@bxshefby/b24ui-nuxt'
```

## Примеры {#examples}

Введите слово и нажмите Enter. Escape запрашивает закрытие открытого редактора. Пример выводит последнюю отправленную строку.

::component-example
---
name: 'filter-trigger-basic-example'
collapse: true
---
::

## API {#api}

### Свойства

| Имя | Тип | Поведение |
| --- | --- | --- |
| `open` | `boolean` | Обязательное состояние редактора, `v-model:open`. |
| `search` | `string` | Обязательная строка ввода, `v-model:search`. |
| `summary` | `ApplySummary` | Обязательный объект с массивом `tokens: FilterToken[]`. |
| `disabled`, `loading` | `boolean` | Отключают действия, загрузка помечает область занятой. |
| `label`, `clearLabel`, `removeLabel` | `string` | По умолчанию «Фильтр и поиск», «Очистить фильтр», «Удалить». |

### События и управление

- `update:open(boolean)` и `update:search(string)` требуют обновить соответствующие свойства.
- `submit()` отправляет текущий ввод. `clear()` просит очистить выбор.
- `remove(token: FilterToken)` снимает одно условие. `removeGroup(tokens: FilterToken[])` относится только к меткам за первыми двумя.
- Слотов нет. Публичный метод `focus()` переводит фокус на доступный элемент строки.

### Ограничения и частые ошибки

При ширине контейнера до 350 пикселей закрытая строка сворачивается в кнопку со счётчиком. Полная строка показывает до двух меток и группу остальных. Передавайте устойчивый `id`, подпись `label` и вид `kind` каждой метки. Компонент не удаляет условия самостоятельно. После удаления синхронизируйте запрос и `summary`, иначе метка появится снова.
