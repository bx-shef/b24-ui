---
title: FilterPanel
description: Поиск и фильтрация списка с черновиком условий, шаблонами и сохранением состояния.
category: filter
keywords:
  - фильтр
  - поиск
  - пресеты
  - FilterSnapshot
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/23174ff422b6e82c9cc906633e8ffa98ed2c1b37/src/runtime/components/FilterPanel.vue
---

[Фильтрация — общий пример сделок и компаний](/docs/components/filter/#demo)

## Использование :badge{label="Soon" class="align-text-top"} {#usage}

Введите текст в строку поиска. По умолчанию через 500 мс после последнего ввода панель отправит событие `apply`. Enter в поиске отправляет его сразу. Приложение само загружает данные. Чтобы уточнить условия, откройте фильтр, выберите оператор, введите значение и нажмите «Найти». На узком экране откроется диалог. Escape отменяет неподтверждённые значения. Уже выполненный поиск и отдельно сохранённый порядок полей останутся.

«Сбросить» очищает условия, поиск и выбранный шаблон. Чтобы вернуть исходный набор полей, нажмите «Вернуть поля по умолчанию». Для снятия отдельного условия удалите его метку в [строке поиска](/docs/components/filter-trigger).

В Nuxt компоненты доступны с префиксом `B24`. Для явного импорта используйте пути пакета.

```ts
import B24FilterPanel from '@bxshefby/b24ui-nuxt/components/FilterPanel.vue'
import B24FilterField from '@bxshefby/b24ui-nuxt/components/FilterField.vue'
import type { FieldSchema, FilterSnapshot } from '@bxshefby/b24ui-nuxt'
```

### Простейший фильтр {#simple}

Панель редактирует копию снимка. В слоте `field` подключите [редактор условия](/docs/components/filter-field). Передайте в `modelValue` результат `apply`. У панели нет события `update:modelValue`, поэтому одного `v-model` недостаточно.

::component-example
---
name: 'filter-simple-example'
collapse: true
---
::

Для отбора только по полям передайте `:searchable="false"`. Кнопка «Фильтр» открывает условия без строки поиска. Кнопка подтверждения в этом режиме называется «Применить». Скрытый поиск по умолчанию исключается из снимка. Если включить `preserveSearchOnDisable`, текст останется видимым в отдельной метке.

## Примеры {#examples}

### Инициализация из JSON {#json}

Передавайте `applied` и `visibleFields`, при необходимости добавьте `search` и `presetId`. Утилита `createFilterSnapshot` строит подписи заново. Для именованного фильтра передайте актуальный `FilterPreset` третьим аргументом. Ошибку чтения внешних данных обработайте до запроса строк. Не заменяйте повреждённые ограничения пустым запросом.

::component-example
---
name: 'filter-json-example'
collapse: true
---
::

### Управление через публичные методы {#methods}

Получите ссылку после монтирования. `setValues` меняет черновик. Вызовите `apply` после успешной установки.

::component-example
---
name: 'filter-methods-example'
collapse: true
---
::

### Фильтр и B24Table {#table}

Введите «чай» в верхней строке. Останутся два заказа. В поле «Количество от» укажите 3 и нажмите «Найти». Останется только чёрный чай. Очистите число и примените фильтр снова. Оба заказа с чаем вернутся, поскольку текст поиска сохранился. Пример поддерживает одно числовое условие с оператором `>=`. [Таблица](/docs/components/table) получает отобранные строки. При серверной загрузке сбрасывайте `pageIndex` на ноль, отменяйте предыдущий запрос и игнорируйте его запоздалый ответ.

::component-example
---
name: 'filter-table-example'
collapse: true
---
::

### Фильтр без таблицы {#cards}

Тот же снимок подходит для карточек, канбана или счётчика. Введите «ка», затем удалите текст.

::component-example
---
name: 'filter-cards-example'
collapse: true
---
::

### Пользовательский провайдер {#provider}

Для строк списка реализуйте `FilterDataSource<Row>`. Пример поддерживает один набор заказов и оператор `contains`. Введите «чай». Сравните результат `list` и общее количество из `count`. Число возвращается строкой, `null` означает неизвестное количество.

::component-example
---
name: 'filter-source-example'
collapse: true
---
::

Методы `listDatasets(context, signal)` и `getSchema(datasetId, signal)` описывают доступные наборы и поля. Для перечислений реализуйте `listOptions(field, query, signal)` с постраничным ответом. В примере перечислений нет. В приложении проверяйте всю область доступа, ограничения выдачи, поля и сортировку до чтения данных.

Этот `EntityProvider` ищет среди трёх вымышленных компаний. Откройте [селектор](/docs/components/entity-selector) и введите «юг». В сетевом адаптере передавайте `signal` запросу и проверяйте права для каждой страницы.

::component-example
---
name: 'filter-provider-example'
collapse: true
---
::

### Сохранение в localStorage {#local-storage}

Примените запрос, нажмите «Сохранить», измените запрос и выберите «Загрузить». Сохраняется применённый снимок. Запись останется в профиле браузера до удаления. Используйте тестовые слова без персональных данных.

::component-example
---
name: 'filter-local-example'
collapse: true
---
::

### Внешнее асинхронное хранилище {#async-storage}

Пример подключает Cache Storage к `createFilterStorage` в защищённом контексте браузера. Данные остаются на устройстве. Для синхронизации между устройствами замените тело `getItem`, `setItem` и `removeItem` вызовами своего сервиса. Проверяйте формат записи и права на сервере.

::component-example
---
name: 'filter-external-example'
collapse: true
---
::

### Подключение Битрикс24 через JS SDK {#sdk}

Пример выполняется в приложении с авторизованным `B24Frame` или `B24Hook` из `@bxshefby/b24jssdk`. В проекте с поддержкой импорта TypeScript и allowJs подключите [адаптер сделок](https://github.com/bx-shef/b24-ui/blob/7637436dddda747cad52da7c06e32330d96d5348/tools/filter-sdk/provider.mjs) из файла в корне проекта. Он относится к примеру приложения и не входит в пакет UI. Публичная страница документации не обращается к порталу.

```ts
import type { Query } from '@bxshefby/b24ui-nuxt'
import { connectDeals } from './tools/filter-sdk/provider.mjs'

export async function loadDeals(
  client: Parameters<typeof connectDeals>[0],
  host: Parameters<typeof connectDeals>[1],
  query: Query,
  signal: AbortSignal
) {
  const source = connectDeals(client, host)
  const schema = await source.getSchema(host.scope.dataset, signal)
  const rows = await source.list(query, signal)
  return { schema, rows }
}
```

Передайте в `host` актуальные `scope`, `baseScope`, `permissions` и `operators`. В `query` укажите ту же область, `applied` из события панели, доступные `select` и `sorting`, `pageIndex` и `pageSize`. Для текстового поиска задайте `searchField` с поддерживаемой операцией. Свободной строки `search` в `Query` нет. Храните секреты вебхука на сервере.

### Настройка колонок {#columns}

Откройте [каталог](/docs/components/field-catalog-dialog), добавьте город, переместите его выше названия и подтвердите выбор. В `columns` используйте право показа. Набор столбцов таблицы и поля формы фильтрации можно менять независимо.

::component-example
---
name: 'filter-columns-example'
collapse: true
---
::

### Несколько независимых фильтров {#independent}

У каждого списка свой `ref`. При сохранении в одной области назначьте разные `filterId`. Измените поиск в заказах и проверьте, что поставщики сохранили свой запрос.

::component-example
---
name: 'filter-independent-example'
collapse: true
---
::

### Восстановление последнего состояния {#restore}

Примените запрос и обновите страницу. Загрузка начинается в `onMounted`, поэтому браузерное хранилище не требуется при серверном рендеринге. «Удалить запись» вернёт исходный снимок.

::component-example
---
name: 'filter-restore-example'
collapse: true
---
::

`resolveFilterView` выбирает первый доступный вариант в порядке `explicit`, результат `load()`, `initial`, `pinned`, `defaults`. Отсутствующая запись возвращает `null`. Ошибка чтения прерывает восстановление. Предложите повторить загрузку или явно удалить запись.

- `createFilterStorage(localStorage).view` хранит `ViewState` со снимком без `summary`, сортировкой и размером страницы. Исключите частный текст и чувствительные значения перед записью.
- `layout` хранит `LayoutState` с `visibleFields` и `select`. Ключ обоих хранилищ учитывает `memberId`, `install`, `user`, `context`, `dataset`, `revision` и `filterId`.
- При смене [источника](/docs/components/dataset-selector) или прав отмените запросы, очистите старые данные, пересоздайте панель с новым `key`. Проверьте поля, сортировку, размер страницы и доступность шаблона до показа записей.

## API {#api}

### Свойства {#props}

| Свойство | Тип | Назначение |
| --- | --- | --- |
| `modelValue` | `FilterSnapshot` | Обязательный применённый снимок. Внешняя замена отменяет черновик. |
| `defaults` | `FilterSnapshot` | Обязательные исходные настройки полей. |
| `fields` | `FieldSchema[]` | Обязательная схема. Для поиска без полей передайте пустой массив. |
| `searchable` | `boolean` | Показывать строку поиска. По умолчанию включено. |
| `preserveSearchOnDisable` | `boolean` | При отключённом поиске сохранять текст в `getValues()` и `apply`. По умолчанию выключено. Условия по полям сохраняются всегда. |
| `searchDelay` | `number` или `false` | Задержка в мс, по умолчанию 500. `false` включает ручную отправку. |
| `searchField`, `searchOperator` | `FieldKey`, `FilterOperator` | Поиск как условие по полю. Оператор по умолчанию `contains`. Без поля текст передаётся отдельно в `search`. |
| `presets`, `persistedPreset` | `FilterPreset[]`, `FilterPreset` | Доступные шаблоны и подтверждённая версия текущего. |
| `inlinePreset` | `boolean` | Разрешает править простую группу И шаблона с уникальными полями в редакторах. |
| `validateCustomCondition` | `(field: FieldSchema, condition: FilterCondition) => boolean` | Проверка объявленной в схеме операции за пределами встроенного редактора. |
| `disabled`, `loading`, `error` | `boolean`, `boolean`, `string` | Блокируют применение. При загрузке и отключении нельзя открыть панель. |

### События {#events}

| Событие | Аргументы и действие |
| --- | --- |
| `show`, `cancel` | Без аргументов. Открытие и отмена открытой панели. |
| `blur` | Причина закрытия `cancel`, `apply`, `clear` или `external`. |
| `search-input` | Введённый текст `string`. Автопоиск использует применённые условия и сохраняет незавершённые правки отдельно. |
| `before-apply` | `FilterSnapshot` и действие `apply` или `clear`. Это уведомление без права вето. |
| `clear` | `FilterSnapshot` после сброса. Для загрузки строк достаточно подписки на `apply`. |
| `apply` | `FilterSnapshot` и `0` для первой страницы. |
| `update:visibleFields` | `FieldKey[]` для сохранения состава и порядка отдельно от значений. |
| `preset-select` | `id: string` при выборе шаблона в черновике. |

### Слоты {#slots}

Тип `FilterPanelSlots` экспортируется из пакета. Все три слота также получают `b24ui` с функциями темы.

- `field` передаёт `field`, `condition`, `update(condition?)` и `invalid(reason?)`. Передайте обе функции редактору, чтобы ошибка ввода блокировала применение.
- `catalog` передаёт `visibleFields` и `setFields(keys)` для выбора полей.
- `presets` передаёт `draft`, `select(preset)`, `replace(snapshot)`, `invalid`, `detachPreset()` и `persistedPreset` для [списка шаблонов](/docs/components/preset-list).

### Публичные методы {#expose}

| Метод | Результат |
| --- | --- |
| `open()`, `close()` | Открыть панель или отменить черновик. |
| `getValues()` | Независимая копия черновика типа `FilterSnapshot`. |
| `setValues(snapshot)` | Заменить черновик. Возвращает `boolean`. |
| `setPreset(id)` | Выбрать по строковому ID из `presets`. Возвращает `boolean`. |
| `extendFilter(conditions)` | Обновить поля из `FilterCondition[]`. Возвращает `boolean`. |
| `apply()` | Применить допустимый черновик. Отследите успех через `apply`. |
| `reset({ keepSearch: true })` | Сбросить и применить с сохранением текста. Без аргумента очищает и поиск. |

### Ограничения и частые ошибки {#limitations}

`FilterGroup` содержит `logic` со значением `and` или `or` и массив `conditions` из групп и условий. Условие содержит `field`, `operator` и `value`. Для шаблона первая группа внутри корневого `and` хранит условия шаблона. Метки `summary.tokens` служат для показа. Запрос стройте по `applied` и `search`.

Ключ поля непрозрачен. Не получайте REST-имя разбиением ключа по точке. Сверяйте операторы с `field.operators`, доступность с `capabilities` и `permissions`. Обязательные серверные ограничения применяйте при каждом запросе, включая сброс. Если метод вернул `false`, проверьте блокировку панели, доступность полей и форму снимка.

## Тема {#theme}

Передайте `class` для корневого элемента. Через `b24ui` можно изменить расстояние между полями. В примере `bindings` содержит свойства компонента из раздела [«Использование»](#usage).

```vue
<B24FilterPanel
  v-bind="bindings"
  class="min-w-0"
  :b24ui="{ fields: 'space-y-3' }"
/>
```

:component-theme
