# Мастер с проверкой данных

wizard мастер пошагов шага потока

[#646](https://github.com/bx-shef/b24-ui/issues/646) [#652](https://github.com/bx-shef/b24-ui/issues/652) [#612](https://github.com/bx-shef/b24-ui/issues/612) [#660](https://github.com/bx-shef/b24-ui/issues/660)

## Композиция

Для зависимых шагов показывайте текущий этап и итог перед запуском. Независимые секции оставьте на одной странице с B24FormField. В панели навигация живёт в #footer.

## Поведение

Один черновик над шагами. Проверяйте текущий шаг до перехода, указывайте ошибку рядом с полем. Назад сохраняет ввод. При отказе покажите причину у первого неверного поля и переведите туда фокус. Не оставляйте недоступную кнопку без видимого объяснения. В сводке держите подпись и значение вместе. Единственное финальное действие блокируется на время запроса. При ошибке сохраняйте данные для повтора.

## Приёмка

- Открыть → виден первый шаг
- Ввести пробелы → переход заблокирован
- Ввести имя → переход доступен
- Продолжить → показано имя
- Вернуться → ввод сохранён
- Изменить имя → итог обновляется
- Сузить экран → кнопки доступны
- Дойти до проверки → запуск ещё не выполнен
- Запустить → показан результат
- Повторить клик → повторный запуск невозможен

## Play

```vue
<script setup lang="ts">
import { nextTick, ref } from 'vue'
const step = ref(1)
const name = ref('')
const attempted = ref(false)
const root = ref<HTMLElement>()
async function go(to: number) {
  attempted.value = to === 2 && !name.value.trim()
  if (!attempted.value) step.value = to
  await nextTick()
  root.value?.querySelector<HTMLElement>(step.value === 1 ? 'input' : 'h2')?.focus()
}
</script>

<template>
  <section ref="root" class="space-y-4 p-4 [overflow-wrap:anywhere]">
    <h2 tabindex="-1" aria-live="polite">{{ step === 1 ? '1 из 2 · Проект' : step === 2 ? '2 из 2 · Проверка' : 'Проект запущен' }}</h2>
    <form v-if="step === 1" class="space-y-3" novalidate @submit.prevent="go(2)">
      <B24FormField label="Название" required :error="attempted && !name.trim() ? 'Введите название' : undefined">
        <B24Input v-model="name" />
      </B24FormField>
      <B24Button label="Далее" type="submit" />
    </form>
    <p v-else>Проект <strong>{{ name.trim() }}</strong></p>
    <div v-if="step === 2" class="flex flex-wrap gap-2">
      <B24Button label="Назад" @click="go(1)" />
      <B24Button label="Запустить" @click="go(3)" />
    </div>
  </section>
</template>
```
