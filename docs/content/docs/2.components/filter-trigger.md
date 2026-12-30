---
title: FilterTrigger
description: Строка поиска с метками активных условий и кнопкой открытия фильтра.
category: filter
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/23174ff422b6e82c9cc906633e8ffa98ed2c1b37/src/runtime/components/FilterTrigger.vue
---

[Фильтрация — общий пример сделок и компаний](/docs/components/filter/#search)

## Использование :badge{label="Soon" class="align-text-top"} {#usage}

[FilterPanel](/docs/components/filter-panel) уже содержит строку поиска. Подключите её отдельно, если приложение само показывает редактор и управляет запросами.

```ts
import B24FilterTrigger from '@bxshefby/b24ui-nuxt/components/FilterTrigger.vue'
import type { ApplySummary, FilterToken } from '@bxshefby/b24ui-nuxt'
```

Для отбора только по полям передайте `:searchable="false"`. Кнопка «Фильтр» открывает условия без строки поиска. Строка передаёт ввод через `update:search`. За задержку отвечает родительская панель. Enter вызывает `submit` сразу.

При `searchable=true` справа находится лупа. При `searchable=false` текстовый ввод отсутствует, воронка открывает панель условий. Когда выбраны значения, кнопка открытия и сброс остаются у правого края. В компактном режиме оба варианта сворачиваются в воронку со счётчиком.

## Примеры {#examples}

Введите слово и нажмите Enter. Escape запрашивает закрытие открытого редактора. Пример выводит последнюю отправленную строку.

::component-example
---
name: 'filter-trigger-basic-example'
collapse: true
---
::

## API {#api}

### Свойства {#props}

| Имя | Тип | Поведение |
| --- | --- | --- |
| `searchable` | `boolean` | По умолчанию включено. При `false` показывается кнопка «Фильтр». |
| `open` | `boolean` | Обязательное состояние редактора, `v-model:open`. |
| `search` | `string` | Обязательная строка ввода, `v-model:search`. |
| `summary` | `ApplySummary` | Обязательный объект с массивом `tokens: FilterToken[]`. |
| `disabled`, `loading` | `boolean` | Отключают действия, загрузка помечает область занятой. |
| `label`, `clearLabel`, `removeLabel` | `string` | По умолчанию «Фильтр и поиск», «Очистить фильтр», «Удалить». |

### События и управление {#events}

- `update:open(boolean)` и `update:search(string)` требуют обновить соответствующие свойства.
- `submit()` отправляет текущий ввод. `clear()` просит очистить выбор.
- `remove(token: FilterToken)` снимает одно условие. `removeGroup(tokens: FilterToken[])` относится только к меткам за первыми двумя.
- Слотов нет. Публичный метод `focus()` переводит фокус на доступный элемент строки.

### Ограничения и частые ошибки {#limitations}

При ширине контейнера до 350 пикселей закрытая строка сворачивается в кнопку со счётчиком. Полная строка показывает до двух меток и группу остальных. Передавайте устойчивый `id`, подпись `label` и вид `kind` каждой метки. Компонент не удаляет условия самостоятельно. После удаления синхронизируйте запрос и `summary`, иначе метка появится снова.

## Тема {#theme}

Передайте `class` для корневого элемента. Через `b24ui` можно изменить начертание меток. В примере `bindings` содержит свойства компонента из раздела [«Использование»](#usage).

```vue
<B24FilterTrigger
  v-bind="bindings"
  class="min-w-0"
  :b24ui="{ token: 'font-semibold' }"
/>
```

:component-theme
