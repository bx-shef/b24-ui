---
title: FieldCatalogDialog
description: 'Выбор полей для фильтра или столбцов таблицы.'
category: data
---

## Выбор полей :badge{label="Soon" class="align-text-top"}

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

Только «Применить» передаёт новый массив. Escape и «Отмена» отбрасывают изменения. Для внешнего управления доступен `v-model:open`. Передавайте стабильные массивы, так как замена полей или выбора заново открывает исходный набор. При `loading`, `disabled`, ошибке `error` и пустой схеме применение заблокировано.
