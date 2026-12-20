# Форма компании

company форм компании реквизит B24FormField обязательн черновик инн

[Живая форма](https://github.com/bx-shef/b24-ui/issues/528)

## Композиция

REPO Открытый пример меняйте в чате Play. Учебная форма компании доступна отдельно по прямому адресу /play/?studio=company. Для произвольного Vue сначала проверьте конкретные привязки. B24FormField отвечает за подпись и показ ошибки, B24Input за ввод. Обязательность проверяет прикладная логика. Группируйте редкие поля за понятной кнопкой. Основное действие оставьте в зоне досягаемости без перекрытия полей.

## Поведение

OWNER Одна фраза меняет структуру. Идентичность поля задаёт стабильный ключ, введённое хранится отдельно. При ошибке раскрыть группу до фокуса. Перестановка не меняет значение. Учитывать reduced motion. Запретить удаление непроверенного черновика. При аудите назвать наблюдаемое последствие и способ повторной проверки. Ссылкой делиться только структурой.

## Приёмка

- Какой ключ у поля? → Стабильный id
- Откуда обязательность? → Правило проверки и атрибут
- Как показать ошибку в группе? → Сначала раскрыть
- Что с фокусом при ошибке? → На первое неверное поле
- Что теряется при перестановке? → Ничего
- Что сохранить при отмене? → Ручной ввод
- Что передать в ссылку? → Только структуру
- Что при ограничении движения? → Мгновенная смена
- Что при двух похожих полях? → Уточнить цель
- Как проверить перекрытие? → Проверить видимость и попадание указателя

## Play

```vue
<script setup lang="ts">
import { ref, reactive, nextTick } from 'vue'
const fields = ref(['Название', 'Телефон'])
const draft = reactive<Record<string, string>>({})
const attempted = ref(false)
const form = ref<HTMLFormElement>()
async function validate() {
  attempted.value = true
  await nextTick()
  if (!draft['Название']?.trim()) form.value?.querySelector('input[required]')?.focus()
}
</script>

<template>
  <form ref="form" class="space-y-3" novalidate @submit.prevent="validate">
    <B24FormField v-for="field in fields" :key="field" :label="field" :required="field === 'Название'" :error="attempted && field === 'Название' && !draft[field]?.trim() ? 'Введите название' : undefined">
      <B24Input v-model="draft[field]" :required="field === 'Название'" />
    </B24FormField>
    <B24Button type="button" label="Поменять порядок" @click="fields.reverse()" />
    <B24Button type="submit" label="Проверить" color="air-primary" />
  </form>
</template>
```
