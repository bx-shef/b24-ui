# Карточка с редактированием на месте

record регламент вложенн пунктами правки view/edit

[#433](https://github.com/bx-shef/b24-ui/issues/433) [#644](https://github.com/bx-shef/b24-ui/issues/644) [#456](https://github.com/bx-shef/b24-ui/issues/456)

## Композиция

Оставьте заголовок и контекст одной карточки при смене режима. Для короткой сводки из строки достаточно B24Popover, для длинной правки используйте одну B24Slideover. Сохраняйте устойчивые ключи строк. Вынесите имя объекта над дочерними полями. Объедините пункты через fieldset с видимым legend и отдельным отступом. Сверьте иерархию при узкой ширине и крупном шрифте.

## Поведение

Создайте отдельные копии изменяемых вложенных объектов. Отмена удаляет копию. При ошибке сохранения оставьте ввод. Проверяйте обрезанные пробелы. После смены режима переведите фокус в поле или обратно к действию.

## Приёмка

- Начать правку → видны текущие значения
- Изменить вложенный пункт и отменить → исходный текст сохранён
- Изменить два пункта → меняются разные строки
- Очистить название → сохранение недоступно
- Ввести пробелы в пункт → сохранение недоступно
- Вернуть текст → доступно сохранение
- Сохранить → виден новый текст
- Открыть снова → подставлены сохранённые значения
- Сузить экран → длинные слова переносятся
- Переключить режим клавиатурой → фокус внутри карточки

## Play

```vue
<script setup lang="ts">
import { nextTick, ref } from 'vue'
const record = ref({ title: 'Проверка заказа', rows: [{ id: 1, text: 'Сверить адрес' }, { id: 2, text: 'Проверить упаковку' }] })
const draft = ref<typeof record.value>()
const card = ref<HTMLElement>()
async function change(edit: boolean) {
  draft.value = edit ? { ...record.value, rows: record.value.rows.map(row => ({ ...row })) } : undefined
  await nextTick()
  card.value?.querySelector<HTMLElement>(edit ? 'input' : 'button')?.focus()
}
</script>

<template>
  <section ref="card" class="space-y-3 p-4 [overflow-wrap:anywhere]">
    <h2 class="text-xl font-semibold">Регламент</h2>
    <template v-if="draft">
      <B24FormField label="Название" required><B24Input v-model="draft.title" /></B24FormField>
      <fieldset class="min-w-0 space-y-3 border-l pl-4">
        <legend class="font-medium">Пункты</legend>
        <B24FormField v-for="(row, i) in draft.rows" :key="row.id" :label="'Пункт ' + (i + 1)" required>
          <B24Input v-model="row.text" />
        </B24FormField>
      </fieldset>
      <B24Button label="Отмена" @click="change(false)" />
      <B24Button label="Сохранить" :disabled="!draft.title.trim() || draft.rows.some(row => !row.text.trim())" @click="record = draft; change(false)" />
    </template>
    <template v-else>
      <strong>{{ record.title }}</strong>
      <p v-for="row in record.rows" :key="row.id">{{ row.text }}</p>
      <B24Button label="Изменить" @click="change(true)" />
    </template>
  </section>
</template>
```
