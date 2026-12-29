---
title: DatasetSelector
description: 'Проверка смены источника таблицы перед применением.'
category: data
---

## Использование {#usage}

Создайте провайдер на один проверенный контекст портала, установки, пользователя и размещения. Он хранит обязательные ограничения выборки и проверяет права на каждый запрос. Группы связанных сущностей CRM остаются внутри схемы. BI использует отдельный адаптер с проверкой графика.

## Примеры {#examples}

```vue
<script setup lang="ts">
import { shallowRef } from 'vue'
import DatasetSelector from '@bxshefby/b24ui-nuxt/components/DatasetSelector.vue'
import type { DatasetProvider, FilterContext, FilterSchema, Query } from '@bxshefby/b24ui-nuxt'

const props = defineProps<{
  context: FilterContext
  provider: DatasetProvider
  initial: { query: Query, schema: FilterSchema }
  validate: (query: Query, schema: FilterSchema, signal: AbortSignal) => Promise<boolean>
  invalidate: () => void
}>()
const state = shallowRef(props.initial)
const mapping = { 'crm.deal.title': 'bi.orders.title' } as const
function apply(query: Query, schema: FilterSchema) {
  state.value = { query, schema }
}
</script>

<template>
  <DatasetSelector
    :context="context" :provider="provider" :query="state.query"
    :current="state.schema" :mapping="mapping" :validate="validate"
    @invalidate="invalidate" @apply="apply"
  />
</template>
```

## API {#api}

| Свойство | Тип и назначение |
| --- | --- |
| `context` | Обязательный `FilterContext` с порталом, установкой, пользователем и контекстом. |
| `provider` | Обязательный `DatasetProvider` для списка и схемы. |
| `current`, `query` | Обязательные `FilterSchema` и `Query` применённого источника. |
| `validate` | Обязательная функция `(query: Query, schema: FilterSchema, signal: AbortSignal) => Promise<boolean>`. Верните `true` для подтверждения. |
| `mapping` | Необязательный `Partial<Record<FieldKey, FieldKey>>` для переноса ключей. |
| `disabled` | Логическая блокировка выбора. |

События `invalidate()`, `cancel()` и `apply(query: Query, schema: FilterSchema)` позволяют управлять загрузкой. Слот по умолчанию получает `query` и `schema` будущего источника. Публичных методов нет. При ошибке загрузки сохраните текущую выдачу и дайте пользователю повторить выбор.

### Ограничения и частые ошибки

Компонент вызывает `listDatasets(context, signal)`, затем `getSchema(id, signal)`. При выборе отмените запросы таблицы и увеличьте номер поколения по событию `invalidate`. Поздние ответы схемы и валидации селектор игнорирует сам. При `cancel` прежняя схема и фильтры остаются, при необходимости возобновите их загрузку.

Сопоставление идёт по ключам. Задайте `mapping` явно для разных ключей. Проверьте смысл сопоставления и допустимость значений в `validate`. Неподдерживаемые поля, операции и сортировки перечислены перед переходом. Отмена сохраняет исходные данные. После явного подтверждения пустые вложенные группы удаляются, страница сбрасывается на первую. Даже при пустом пользовательском фильтре провайдер обязан применять базовые ограничения. Загружайте пресеты только в новом контексте с идентификатором источника и ревизией.

В слоте доступны предполагаемые `schema` и `query`. Для BI храните выбор графика и колонки в отдельном черновике. Вызывайте `listOptions` с областью новой схемы, поиском и зависимостями. При изменении родителя сбросьте зависимое значение. Проверяйте допустимость графика, оператора и значения в адаптере перед Apply и при восстановлении. Синтетический пример в тестах использует регион по умолчанию, каскад городов и диапазон суммы только для графика выручки. Реальный редактор BI требует отдельной проверки.
