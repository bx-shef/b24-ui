# Таблицы данных

Готовые приёмы вывода и управления табличными данными.

## Поиск, условия и пресеты

Начните с [общего примера фильтрации](https://b24-ui.bx-shef.by/raw/docs/components/filter.md). Для MCP запросите `b24-ui-get-documentation-page` с `path: "/docs/components/filter/"`. Получите список компонентов через `b24-ui-search-components` с `category: "filter"`. Для точных типов, событий и слотов используйте `b24-ui-get-component` с именем нужного компонента.

1. Передайте в `B24FilterPanel` схему доступных полей и операторов. В слоте редактора используйте `B24FilterField`. Если поиск по тексту не поддерживается, задайте `:searchable="false"`. В этом режиме панель открывает воронка. При включённом поиске на широкой панели видна лупа.
2. По событию `apply` передайте поставщику данных текст `search` и дерево условий `applied` из снимка. Учитывайте оба ограничения, сбросьте страницу на первую и обновите строки и счётчик `B24Table` вместе. Подписи меток нужны только для показа. Не дублируйте текст поиска в поле названия.
3. При выборе личного фильтра передайте сохранённую запись в `persistedPreset` панели и передайте значение из слота `presets` в `B24PresetList`. После повторного входа восстановите запись из хранилища. Проверяйте `expectedRevision` при записи, чтобы случайно не перезаписать изменения из другой вкладки. [Пример передачи версии](https://b24-ui.bx-shef.by/raw/docs/components/preset-list.md).
4. Хранилище подключает приложение. Разделяйте состояние по пользователю, контексту, источнику, версии схемы и фильтру. Проверьте в новом окне восстановление текста, условий, порядка полей и столбцов, а также изоляцию источников. При очистке суммы снимайте только это условие. Ноль и логическое `false` остаются значениями.

## Простая таблица

```vue
<script setup lang="ts">
import type { TableColumn } from '@bxshefby/b24ui-nuxt'

const data = ref([
  { name: 'Анна', email: 'alice@example.com', role: 'Администратор' },
  { name: 'Борис', email: 'bob@example.com', role: 'Редактор' }
])

const columns: TableColumn<typeof data.value[number]>[] = [{
  accessorKey: 'name',
  header: 'Имя'
}, {
  accessorKey: 'email',
  header: 'E-mail'
}, {
  accessorKey: 'role',
  header: 'Роль'
}]
</script>

<template>
  <B24Table :data="data" :columns="columns" />
</template>
```

## С поиском и фильтрами (дашборд)

```vue
<script setup lang="ts">
import type { TableColumn } from '@bxshefby/b24ui-nuxt'

const search = ref('')
const roleFilter = ref('Все')

const rows = ref([
  { name: 'Анна', email: 'alice@example.com', role: 'Администратор', status: 'Активен' },
  { name: 'Борис', email: 'bob@example.com', role: 'Редактор', status: 'Неактивен' }
])

const columns: TableColumn[] = [
  { accessorKey: 'name', header: 'Имя' },
  { accessorKey: 'email', header: 'E-mail' },
  { accessorKey: 'role', header: 'Роль' },
  { accessorKey: 'status', header: 'Статус' },
  { id: 'actions' }
]

const filteredRows = computed(() => {
  return rows.value.filter(row => {
    const matchesSearch = !search.value || row.name.toLowerCase().includes(search.value.toLowerCase())
    const matchesRole = roleFilter.value === 'Все' || row.role === roleFilter.value
    return matchesSearch && matchesRole
  })
})
</script>

<template>
  <B24DashboardPanel>
    <template #header>
      <B24DashboardNavbar title="Пользователи" />

      <B24DashboardToolbar>
        <template #left>
          <B24Input v-model="search" placeholder="Найти пользователя…" />
        </template>
        <template #right>
          <B24Select v-model="roleFilter" :items="['Все', 'Администратор', 'Редактор', 'Наблюдатель']" />
        </template>
      </B24DashboardToolbar>
    </template>

    <template #body>
      <B24Table :data="filteredRows" :columns="columns">
        <template #status-cell="{ row }">
          <B24Badge :color="row.original.status === 'Активен' ? 'air-primary-success' : 'air-tertiary'" :label="row.original.status" />
        </template>

        <template #actions-cell="{ row }">
          <B24DropdownMenu
            :items="[
              [{ label: 'Изменить', icon: 'i-bx24-actions-pencil-draw', onSelect: () => edit(row.original) }],
              [{ label: 'Удалить', icon: 'i-bx24-main-trash-bin', color: 'air-primary-alert', onSelect: () => remove(row.original) }]
            ]"
          >
            <B24Button icon="i-bx24-main-menu" color="air-tertiary-no-accent" size="sm" />
          </B24DropdownMenu>
        </template>
      </B24Table>
    </template>
  </B24DashboardPanel>
</template>
```

## С выбором строк

Выбор строк использует состояние `rowSelection` из TanStack Table — `RowSelectionState` со стабильным ID строки и значением `true` только для выбранных строк. По умолчанию ID — индекс строки. Если данные заменяются, фильтруются до передачи в таблицу или приходят страницами с сервера, задайте `getRowId` со стабильным уникальным строковым ID.

```vue
<script setup lang="ts">
const table = useTemplateRef('table')
import type { RowSelectionState } from '@tanstack/vue-table'

const rowSelection = ref<RowSelectionState>({})
</script>

<template>
  <B24Table ref="table" v-model:row-selection="rowSelection" :data="data" :columns="columns" :get-row-id="row => row.id" />

  <div class="px-4 py-3.5 text-sm text-muted">
    {{ table?.tableApi?.getFilteredSelectedRowModel().rows.length || 0 }} of
    {{ table?.tableApi?.getFilteredRowModel().rows.length || 0 }} строк выбрано.
  </div>
</template>
```

Пример предполагает, что у каждой записи есть уникальный строковый `id`. При серверной пагинации модели выбранных строк включают только записи текущих входных данных. Для массовых действий через несколько страниц храните выбранные ID в `rowSelection`, а не выводите полный выбор из `getSelectedRowModel()` или `getFilteredSelectedRowModel()`. Решите, должна ли смена страницы или фильтра сбрасывать выбор.

Колонку с чекбоксами добавьте через функцию `h`. Для заголовка «выбрать всё» используйте трёхзначный `modelValue` (`true`, `false` или `'indeterminate'`):

```ts
import { h, resolveComponent } from 'vue'

const B24Checkbox = resolveComponent('B24Checkbox')

const columns: TableColumn[] = [{
  id: 'select',
  header: ({ table }) => h(B24Checkbox, {
    'modelValue': table.getIsAllPageRowsSelected() ? true : table.getIsSomePageRowsSelected() ? 'indeterminate' : false,
    'onUpdate:modelValue': (value: boolean | 'indeterminate') => table.toggleAllPageRowsSelected(!!value),
    'aria-label': 'Выбрать все'
  }),
  cell: ({ row }) => h(B24Checkbox, {
    'modelValue': row.getIsSelected(),
    'onUpdate:modelValue': (value: boolean | 'indeterminate') => row.toggleSelected(!!value),
    'aria-label': 'Выбрать строку'
  })
},
// ... остальные колонки
]
```

## С пагинацией

Задайте `v-model:pagination` у `B24Table` и зарегистрируйте `rowPaginationFeature` с `createPaginatedRowModel()` из TanStack, затем свяжите `B24Pagination` с API таблицы. `total` у `B24Pagination` — общее число **элементов** (не страниц): число страниц он считает как `total / items-per-page`.

```vue
<script setup lang="ts">
import { createPaginatedRowModel, rowPaginationFeature } from '@tanstack/vue-table'

const table = useTemplateRef('table')

const features = { rowPaginationFeature, paginatedRowModel: createPaginatedRowModel() }

const pagination = ref({
  pageIndex: 0,
  pageSize: 5
})
</script>

<template>
  <B24Table
    ref="table"
    v-model:pagination="pagination"
    :data="data"
    :columns="columns"
    :features="features"
  />

  <div class="flex justify-end p-4">
    <B24Pagination
      :page="pagination.pageIndex + 1"
      :items-per-page="pagination.pageSize"
      :total="table?.tableApi?.getFilteredRowModel().rows.length"
      @update:page="(p) => table?.tableApi?.setPageIndex(p - 1)"
    />
  </div>
</template>
```

## С асинхронными данными (Nuxt)

Для состояния загрузки используйте `status === 'pending' || status === 'idle'`: `idle` покрывает первую отрисовку до старта `useLazyFetch`.

```vue
<script setup lang="ts">
const { data, status } = useLazyFetch('/api/users', { server: false })
</script>

<template>
  <B24Table :data="data" :columns="columns" :loading="status === 'pending' || status === 'idle'" />
</template>
```

Для серверной пагинации:

```vue
<script setup lang="ts">
const page = ref(1)

const { data, status } = await useAsyncData(
  'users',
  () => $fetch('/api/users', { query: { page: page.value } }),
  { watch: [page] }
)
</script>

<template>
  <B24Table :data="data?.items" :columns="columns" :loading="status === 'pending'" />

  <div class="flex justify-end p-4">
    <B24Pagination v-model:page="page" :total="data?.total" :items-per-page="data?.pageSize" />
  </div>
</template>
```

## Обновление больших наборов данных

B24Table по умолчанию следит за `data` глубоко. Если строки обновляются заменой массива, отключите глубокое слежение — `:watch-options="{ deep: false }"` — и заменяйте массив и каждую изменённую строку, чтобы таблица обновила модели строк.

```vue
<script setup lang="ts">
const rows = shallowRef([{ id: '1', name: 'Анна' }])

function renameRow(id: string, name: string) {
  rows.value = rows.value.map(row => row.id === id ? { ...row, name } : row)
}
</script>

<template>
  <B24Table :data="rows" :watch-options="{ deep: false }" />
</template>
```

С отключённым глубоким слежением не рассчитывайте, что `push()`, `splice()` или правки вложенных полей сами обновят модели строк. Если изменение на месте — часть модели обновления, оставьте слежение по умолчанию.

Отдельная опция `virtualize` ограничивает число отрисованных строк для больших наборов, но глубокое слежение не отключает. Поддержку виртуализации и её ограничения для закреплённых и зафиксированных колонок сверяйте с установленной версией b24ui.

## Советы

- Таблица построена на [TanStack Table v9](https://tanstack.com/table/v9): колонки описываются в формате `ColumnDef` с `accessorKey`, `header`, `cell`.
- Слоты `#<column>-cell` и `#<column>-header` позволяют настраивать отрисовку Vue-шаблонами.
- Либо используйте функцию `h` в свойствах колонки `header` и `cell` для отрисовки на месте.
- Данные строки в слотах берутся через `row.original` (не из `row` напрямую).
- `v-model:row-selection` — для выбора, `v-model:sorting` — для состояния сортировки.
- В дашборде оборачивайте таблицы в `B24DashboardPanel` с панелью инструментов в `#header`.
- Для пустого состояния используйте слот `#empty`.
