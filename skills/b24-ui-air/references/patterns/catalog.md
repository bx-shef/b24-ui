# Каталог у кнопки

каталог приложен выдач B24Popover catalog поиск назад

[#461](https://github.com/bx-shef/b24-ui/issues/461)

## Композиция

LIVE При ширине 390 окно шириной 560 обрезалось. REPO B24Popover с #content у триггера, arrow рисует указатель на якорь. Назад — отдельная B24Button. Поле B24Input, карточки, B24Skeleton, B24Empty. На узком экране ограничить ширину и высоту или перенести тот же поиск в B24Slideover.

## Поведение

Открыть → найти → карточка → Назад с тем же запросом и фокусом. Отличать ожидание от нуля совпадений и ошибки с повтором. Игнорировать устаревший результат. Escape возвращает к триггеру. Скролл внутри выдачи.

## Приёмка

- Как открыть от кнопки? → Привязать поповер
- Как сделать Назад через arrow? → Отдельная кнопка
- Только начали загрузку? → Скелетон
- Успешно получен пустой список? → Пустая выдача
- Запрос упал? → Повтор без сброса
- Ответы пришли не по порядку? → Отбросить старый
- Окно 560 внутри 390? → Ограничить ширину, целиком показать подпись основного действия и проверить нажатие
- Что после Escape? → Фокус на триггере
- Что вернуть после карточки? → Запрос и фокус
- Сотня результатов? → Внутренняя прокрутка

## Play

```vue
<script setup lang="ts">
import { ref, computed, nextTick } from 'vue'
const query = ref('')
const selected = ref('')
const status = ref('ready')
const search = ref<HTMLElement>()
const heading = ref<HTMLElement>()
async function choose(name: string) {
  selected.value = name
  await nextTick()
  heading.value?.focus()
}
const results = computed(() => ['Календарь', 'Почта', 'Склад'].filter(name => name.toLowerCase().includes(query.value.trim().toLowerCase())))
async function back() {
  const index = results.value.indexOf(selected.value)
  selected.value = ''
  await nextTick()
  search.value?.querySelectorAll<HTMLElement>('[data-result]')[index]?.focus()
}
</script>

<template>
  <B24Popover arrow>
    <B24Button label="Каталог" />
    <template #content>
      <div class="w-80 max-w-[90vw] max-h-[70dvh] overflow-auto p-3 space-y-3">
        <template v-if="selected">
          <B24Button label="Назад" @click="back" />
          <h2 ref="heading" tabindex="-1">{{ selected }}</h2>
        </template>
        <div v-else ref="search" class="space-y-2">
          <B24Input v-model="query" aria-label="Поиск" placeholder="Поиск" />
          <select v-model="status" aria-label="Состояние примера">
            <option value="ready">Готово</option>
            <option value="busy">Загрузка</option>
            <option value="error">Ошибка</option>
          </select>
          <B24Skeleton v-if="status === 'busy'" class="h-10 w-full" />
          <B24Button v-else-if="status === 'error'" label="Сбой. Повторить" @click="status = 'ready'" />
          <B24Empty v-else-if="!results.length" title="Ничего не найдено" />
          <div v-else class="flex flex-col gap-2">
            <B24Button v-for="name in results" :key="name" :label="name" data-result @click="choose(name)" />
          </div>
        </div>
      </div>
    </template>
  </B24Popover>
</template>
```
