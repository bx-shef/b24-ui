# Мастер с проверкой данных

wizard мастер пошагов шага потока

[#646](https://github.com/bx-shef/b24-ui/issues/646) [#652](https://github.com/bx-shef/b24-ui/issues/652) [#612](https://github.com/bx-shef/b24-ui/issues/612) [#660](https://github.com/bx-shef/b24-ui/issues/660)

## Композиция

Для зависимых шагов показывайте текущий этап и итог перед запуском. Независимые секции оставьте на одной странице с B24FormField. В панели навигация живёт в #footer.

## Поведение

Один черновик над шагами. Проверяйте текущий шаг до перехода, указывайте ошибку рядом с полем. Назад сохраняет ввод. Единственное финальное действие блокируется на время запроса. При ошибке сохраняйте данные для повтора.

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
import { ref } from 'vue'
const step = ref(1)
const name = ref('')
</script>

<template>
  <section class="space-y-4 p-4 [overflow-wrap:anywhere]">
    <h2 aria-live="polite">{{ step === 1 ? '1 из 2 · Проект' : step === 2 ? '2 из 2 · Проверка' : 'Проект запущен' }}</h2>
    <template v-if="step === 1">
      <B24FormField label="Название" required :error="name && !name.trim() ? 'Введите название' : undefined">
        <B24Input v-model="name" />
      </B24FormField>
      <B24Button label="Далее" :disabled="!name.trim()" @click="step = 2" />
    </template>
    <p v-else>{{ name.trim() }}</p>
    <div v-if="step === 2" class="flex flex-wrap gap-2">
      <B24Button label="Назад" @click="step = 1" />
      <B24Button label="Запустить" @click="step = 3" />
    </div>
  </section>
</template>
```
