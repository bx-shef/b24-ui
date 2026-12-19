# Сценарии и расписание

расписан сценар шаблон периодичност запуск scenarios

[#479](https://github.com/bx-shef/b24-ui/issues/479) [#480](https://github.com/bx-shef/b24-ui/issues/480)

## Композиция

SCREEN Меню часов, расписание 800×660 со списком 292 и тремя пресетами. Отдельно быстрый выбор сценария и полный каталог в B24Modal. Категория → список с избранным → инструкция. Замеры не фиксировать на телефоне. B24Popover, B24Checkbox, B24Input и B24Textarea, состояние хранит приложение.

## Поведение

На узком экране последовательные уровни. Вложенная правка через копию, Назад сохраняет выбор и фильтр. Вставить не значит отправить. Для расписания нужны дата начала, время, хотя бы один день недели, часовой пояс и получатель. Создать расписание отдельно от запуска сейчас. Отмена без записи, Escape закрывает верхний слой.

## Приёмка

- Где быстрый выбор? → Компактное меню
- Как устроен каталог? → Категория, список, инструкция
- Что с избранным? → Сохранить отметки
- Как отменить вложенную правку? → Отбросить копию
- Что при возврате? → Сохранить выбор
- Как уместить три колонки на 390? → Последовательные экраны
- Нет выбранных дней? → Запретить создание
- Как определить время? → Дата, время и часовой пояс
- Кому придёт результат? → Явный получатель
- Создать значит запустить? → Раздельные действия

## Play

```vue
<script setup lang="ts">
import { ref, nextTick } from 'vue'
const preset = ref('Дайджест')
const draft = ref('')
const level = ref(0)
const heading = ref<HTMLElement>()
async function go(to: number) {
  level.value = to
  await nextTick()
  if (matchMedia('(width < 48rem)').matches) heading.value?.focus()
}
const groups = ['Новости', 'Работа']
const group = ref('Новости')
const templates = ref([
  { group: 'Новости', name: 'Дайджест', text: 'Собрать новости', star: false },
  { group: 'Работа', name: 'Отчёт', text: 'Подготовить отчёт', star: false },
  { group: 'Работа', name: 'План', text: 'Предложить план', star: false }
])
const item = ref(templates.value[0])
const copy = ref('')
const date = ref('')
const time = ref('09:00')
const days = ref<string[]>([])
const recipient = ref('Мне')
const result = ref('')
const schedule = ref('')
</script>

<template>
  <div class="p-3 space-y-3">
    <select v-model="preset" aria-label="Шаблон">
      <option v-for="t in templates" :key="t.name">{{ t.name }}</option>
    </select>
    <B24Button label="Вставить" @click="draft += templates.find(t => t.name === preset).text + ' '" />
    <B24Modal title="Сценарии">
      <B24Button label="Библиотека" />
      <template #body="{ close }">
        <h3 ref="heading" tabindex="-1" class="md:sr-only">{{ ['Категории', 'Список', 'Инструкция'][level] }}</h3>
        <B24Button v-if="level" class="md:hidden" label="Назад" @click="go(level - 1)" />
        <div class="grid gap-3 md:grid-cols-3">
          <div class="flex-col gap-2 md:flex" :class="level === 0 ? 'flex' : 'hidden'">
            <B24Button v-for="g in groups" :key="g" :label="g" :aria-pressed="g === group" @click="group = g; item = templates.find(t => t.group === g); go(1)" />
          </div>
          <div class="flex-col gap-2 md:flex" :class="level === 1 ? 'flex' : 'hidden'">
            <B24Button v-for="t in templates.filter(t => t.group === group)" :key="t.name" :label="(t.star ? '★ ' : '') + t.name" :aria-pressed="item === t" @click="item = t; go(2)" />
          </div>
          <div class="space-y-2 md:block" :class="{ hidden: level !== 2 }">
            <p class="wrap-anywhere">{{ item.text }}</p>
            <B24Button label="Избранное" :aria-pressed="item.star" @click="item.star = !item.star" />
            <B24Modal title="Изменить инструкцию">
              <B24Button label="Изменить" @click="copy = item.text" />
              <template #body="{ close: finish }">
                <B24Textarea v-model="copy" aria-label="Текст" />
                <B24Button label="Сохранить" :disabled="!copy.trim()" @click="item.text = copy; finish()" />
              </template>
            </B24Modal>
            <B24Button label="Добавить" @click="draft += item.text + ' '; close()" />
          </div>
        </div>
      </template>
    </B24Modal>
    <B24Textarea v-model="draft" class="w-full" aria-label="Инструкция" />
    <div class="flex flex-wrap gap-2">
      <B24Modal title="Расписание · Минск (UTC+3)">
        <B24Button label="Расписание" />
        <template #body>
          <div class="flex flex-col gap-3">
            <input v-model="date" type="date" aria-label="Начало">
            <input v-model="time" type="time" aria-label="Время">
            <div class="flex flex-wrap gap-2">
              <label v-for="day in ['Пн','Вт','Ср','Чт','Пт','Сб','Вс']" :key="day"><input v-model="days" type="checkbox" :value="day"> {{ day }}</label>
            </div>
            <B24Input v-model="recipient" aria-label="Получатель" />
            <p v-if="!days.length">Выберите хотя бы один день</p>
          </div>
        </template>
        <template #footer="{ close }">
          <B24Button label="Создать" :disabled="!draft.trim() || !days.length || !date || !time || !recipient.trim()" @click="schedule = [draft, date, days.join(', '), time, 'Минск', recipient].join(' · '); close()" />
        </template>
      </B24Modal>
      <B24Button label="Запустить сейчас" :disabled="!draft.trim()" @click="result = draft" />
    </div>
    <p class="wrap-anywhere">План {{ schedule }}</p>
    <p role="status" class="wrap-anywhere">Пробный запуск {{ result }}</p>
  </div>
</template>
```
