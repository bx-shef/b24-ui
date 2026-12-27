# Список компаний

ошибк повтор пусто directory поиск компаний таблиц фильтр выдач B24Table

[Список и карточка](https://github.com/bx-shef/b24-ui/issues/529)

## Композиция

REPO Фильтр B24Input перед B24Table, открытие карточки кнопкой B24Button в ячейке или строке выдачи. На телефоне ограничить горизонтальную прокрутку областью таблицы. Сохранить фильтр при переходе в карточку. При необходимости отдельной панели проверить контракт B24Slideover.

## Поведение

Различать загрузку, пустую базу и пустой результат фильтра. При ошибке дать повтор с тем же запросом. Сохранять выбор по идентификатору компании. У каждой свой черновик. После закрытия карточки вернуть фокус на исходную кнопку или на фильтр, если запись исчезла. Пример покрывает локальный поиск, сортировку и возврат. Было возможно потерять выбор при сортировке по индексу. Проверка — отфильтровать список, сменить порядок, выбрать запись, изменить подпись соседней кнопки и отменить. Должны сохраниться строка, фильтр, порядок и прокрутка.

## Приёмка

- Где поиск? → Перед выдачей
- Нет совпадений? → Изменить или сбросить фильтр
- Где прокрутка? → В таблице
- Что при загрузке? → Индикатор
- Упал запрос? → Повтор с тем же фильтром
- Чем выбрать запись? → Стабильный id
- Где черновик? → Отдельно для каждой компании
- Что восстановить при возврате? → Поиск и фокус
- Запись исчезла? → Фокус на фильтр
- Проверка без мыши? → Tab и Enter

## Play

```vue
<script setup lang="ts">
import { computed, ref, nextTick } from 'vue'
const query = ref('')
const rows = [{ id: 1, name: 'Ромашка' }, { id: 2, name: 'Василёк' }]
const reverse = ref(false)
const selected = ref<number>()
const columns = [{ accessorKey: 'name', header: 'Компания' }]
const results = computed(() => {
  const matches = rows.filter(row => row.name.toLowerCase().includes(query.value.toLowerCase()))
  return reverse.value ? matches.reverse() : matches
})
const current = ref<number>()
let trigger: HTMLElement | null = null
const companyName = computed(() => rows.find(row => row.id === current.value)?.name)
const title = ref<HTMLElement>()
const list = ref<HTMLElement>()
async function select(id: number, event: MouseEvent) {
  trigger = event.currentTarget as HTMLElement
  selected.value = id
  current.value = id
  await nextTick()
  title.value?.focus()
}
async function back() {
  current.value = undefined
  await nextTick()
  if (trigger?.isConnected) trigger.focus()
  else list.value?.querySelector('input')?.focus()
}
</script>

<template>
  <div ref="list" v-show="current === undefined" class="space-y-3">
    <B24Input v-model="query" aria-label="Поиск компаний" />
    <B24Button label="Изменить порядок" @click="reverse = !reverse" />
    <B24Table v-if="results.length" :data="results" :columns="columns" :get-row-id="item => String(item.id)">
      <template #name-cell="{ row }">
        <B24Button :label="row.original.name" :aria-pressed="selected === row.original.id" @click="select(row.original.id, $event)" />
      </template>
    </B24Table>
    <B24Button v-if="!results.length" label="Нет совпадений. Сбросить поиск" @click="query = ''" />
  </div>
  <div v-if="current">
    <h2 ref="title" tabindex="-1">{{ companyName }}</h2>
    <B24Button label="Назад" @click="back" />
  </div>
</template>
```
