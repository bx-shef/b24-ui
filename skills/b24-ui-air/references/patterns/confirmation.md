# Подтверждение удаления

удал подтвержд опасн отмена confirm delete B24Modal B24PageFeature

[Пример библиотеки](https://github.com/bx-shef/b24-ui/blob/main/docs/app/components/content/examples/modal/ModalIllustratedExample.vue)

## Композиция

REPO B24Modal с confirm для решения перед действием. Для короткого вопроса достаточно названия объекта и последствия. Когда нужно разобрать несколько последствий, используйте illustrated с #illustration и B24PageFeature. warning выделяет риск красным градиентом, основную кнопку оставьте синей. B24PromoModal подходит для рассказа о возможности, не для разрешения на удаление.

## Поведение

Изменяйте данные только в @confirm. Не привязывайте удаление к закрытию. Отмена и Escape сохраняют объект. При реальном запросе защитите от повторного нажатия, покажите ошибку и сохраните контекст для повтора. После успеха верните фокус в список, если кнопка исчезла. Пример показывает локальную имитацию.

## Приёмка

- Объект → Вопрос называет конкретную копию
- Последствия → Ясно, что можно восстановить
- Предупреждение → Заметно без одного лишь цвета
- Действие → Глагол и объект
- Отмена → Без удаления
- Escape → Не вызывает подтверждение
- Подтверждение → Один вызов
- Телефон → Действия достижимы при длинном тексте
- Повторное открытие → Нет устаревшего результата
- Фокус → Возвращается к триггеру или в список

## Play

```vue
<script setup lang="ts">
import { ref } from 'vue'

const open = ref(false)
const removed = ref(false)
function removeCopy() {
  removed.value = true
  open.value = false
}
</script>

<template>
  <B24Modal
    v-model:open="open"
    title="Удалить резервную копию проекта?"
    description="Вы больше не сможете восстановить эту версию."
    :confirm="{
      layout: 'illustrated',
      warning: true,
      actions: [
        { key: 'confirm', label: 'Удалить копию' },
        { key: 'cancel', label: 'Отмена' }
      ]
    }"
    @confirm="removeCopy"
  >
    <B24Button label="Удаление копии" @click="removed = false" />

    <template #illustration>
      <div class="rounded-full bg-(--ui-color-design-tinted-bg) p-5">
        <B24Icon name="i-bx24-outline-folder" class="size-14 text-(--ui-color-accent-main-primary)" />
      </div>
    </template>

    <template #body>
      <ul role="list" class="mt-4 grid gap-3">
        <li><B24PageFeature title="Текущие файлы останутся в проекте." /></li>
        <li><B24PageFeature title="Ссылки на копию перестанут работать." /></li>
      </ul>
    </template>

    <template #finePrint>
      Пример работает без доступа к файлам.
    </template>
  </B24Modal>
  <p v-if="removed" role="status">
    Удаление подтверждено только в примере.
  </p>
</template>
```
