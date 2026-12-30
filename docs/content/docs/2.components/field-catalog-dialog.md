---
title: FieldCatalogDialog
description: 'Выбор полей для фильтра или столбцов таблицы.'
category: filter
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/23174ff422b6e82c9cc906633e8ffa98ed2c1b37/src/runtime/components/FieldCatalogDialog.vue
---

[Фильтрация — общий пример сделок и компаний](/docs/components/filter/#columns)

## Использование :badge{label="Soon" class="align-text-top"} {#usage}

Передайте полный список полей одной схемы от провайдера. В режиме `filter` нужны права и возможность фильтрации, в `columns` — показа. Состояние хранит вызывающая сторона по контексту, источнику и режиму. Перед сменой схемы проверьте совместимость сохранённых ключей. Диалог возвращает только доступные ключи текущего режима. Уникальный `key` обязателен даже для полей с одинаковым названием.

```vue
<script setup lang="ts">
import { ref } from 'vue'
import FieldCatalogDialog from '@bxshefby/b24ui-nuxt/components/FieldCatalogDialog.vue'
import type { FieldKey, FieldSchema } from '@bxshefby/b24ui-nuxt'

defineProps<{ fields: FieldSchema[] }>()
const filter = ref<FieldKey[]>([])
const columns = ref<FieldKey[]>([])
</script>

<template>
  <FieldCatalogDialog v-model="filter" mode="filter" :fields="fields">
    <B24Button label="Поля фильтра" />
  </FieldCatalogDialog>
  <FieldCatalogDialog v-model="columns" mode="columns" :fields="fields" flat :searchable="false">
    <B24Button label="Столбцы" />
  </FieldCatalogDialog>
</template>
```

Поиск проверяет название, имя и ключ. «Все найденные» меняет только результаты, выбор группы — только результаты в ней. «Выбрать весь каталог» и «Очистить всё» работают и за пределами поиска. Смешанное состояние учитывает только изменяемые поля. Обязательные выбраны всегда, заблокированные сохраняют исходное значение. «По умолчанию» берёт переданный массив `defaults` или флаги `defaultFilter` и `defaultColumn`.

По умолчанию только «Применить» передаёт новый массив. Escape и «Отмена» отбрасывают изменения. Для внешнего управления доступен `v-model:open`. Передавайте стабильные массивы, так как замена полей или выбора заново открывает исходный набор. При `loading`, `disabled`, ошибке `error` и пустой схеме применение заблокировано.

## Примеры {#examples}

Выберите город и проверьте столбцы таблицы. Чтобы настроить поля [панели](/docs/components/filter-panel), передайте в режиме `filter` значения `visibleFields` и `setFields` из слота `catalog`.

::component-example
---
name: 'filter-columns-example'
collapse: true
---
::

## API {#api}

- Обязательные свойства `fields: readonly FieldSchema[]`, `modelValue: readonly FieldKey[]` и `mode` со значением `filter` или `columns`. Необязательный `defaults` принимает такой же массив ключей.
- Логические свойства `open`, `live`, `flat`, `loading` и `disabled` изначально выключены. `flat` убирает группы. Поиск `searchable` включён. В `error` передавайте текст ошибки.
- `update:open(boolean)` управляет диалогом. `update:modelValue(keys)` передаёт новый `FieldKey[]`. При `live` это происходит уже при изменениях. Если нужна отмена с возвратом, храните исходный массив отдельно или оставьте `live` выключенным.
- `apply(keys)` подтверждает набор, `cancel()` сообщает о нажатии кнопки отмены.
- Слот по умолчанию принимает кнопку открытия без параметров. В обоих слотах доступны функции темы `b24ui`. Слот `actions` также получает `field: FieldSchema` и `selected: boolean` для дополнительных действий в строке.
- Строка `title` заменяет заголовок. Число `columns` от 1 до 4 задаёт количество колонок на широком экране. На узком экране каталог уменьшает их число.
- `reorderable` включает изменение порядка выбранных полей. Событие `reorder(keys: FieldKey[])` передаёт новый порядок, `change(key: FieldKey, checked: boolean)` сообщает об изменении выбора.
- Через ссылку на компонент вызовите `apply()` для подтверждения, `cancel()` для отмены или `reset()` для возврата к значениям по умолчанию.

## Тема {#theme}

Передайте `class` для корневого элемента. Через `b24ui` можно изменить расстояние между элементами панели. В примере `bindings` содержит свойства компонента из раздела [«Использование»](#usage).

```vue
<B24FieldCatalogDialog
  v-bind="bindings"
  class="min-w-0"
  :b24ui="{ toolbar: 'gap-3' }"
/>
```

:component-theme
