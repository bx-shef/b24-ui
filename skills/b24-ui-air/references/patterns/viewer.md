# Просмотр документа с параметрами

viewer документ предпросмотр двухколоночн просмотрщика

[#658](https://github.com/bx-shef/b24-ui/issues/658) [#433](https://github.com/bx-shef/b24-ui/issues/433) [#652](https://github.com/bx-shef/b24-ui/issues/652)

## Композиция

В B24Slideover справа разделите документ и параметры, вынесите действия в #footer. Дайте двум колонкам место по фактической ширине панели. В узком контейнере оставьте один экземпляр формы и ограничьте высоту предпросмотра.

## Поведение

Используйте встроенный переход в нижний лист, не перемонтируйте поля. Проверьте прокрутку текста отдельно от действий. При закрытии сохраните черновик отдельно от применённого значения. Возвращайте фокус на триггер. Мобильная компоновка — рекомендация, её ещё нужно сверить с порталом.

## Приёмка

- Открыть → виден документ
- Прокрутить текст → действия остаются видимыми
- Ввести комментарий → применённый текст прежний
- Сузить до 390 px → поле сохраняет ввод
- Проверить лист → горизонтальной прокрутки нет
- Закрыть → фокус на триггере
- Открыть повторно → черновик сохранён
- Нажать Escape → значение не применено
- Применить → новый текст виден снаружи
- Вернуться на широкий экран → нет второй формы

## Play

```vue
<script setup lang="ts">
import { ref } from 'vue'
const open = ref(false)
const draft = ref('')
const saved = ref('')
</script>

<template>
  <B24Slideover v-model:open="open" side="right" title="Акт проверки" :b24ui="{ content: 'md:w-full md:max-w-5xl' }">
    <B24Button label="Открыть" />
    <template #body>
      <div class="grid w-full min-w-0 gap-4 grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))]">
        <section tabindex="0" aria-label="Предпросмотр" class="max-h-[40dvh] overflow-auto md:max-h-[65dvh]">
          <p v-for="n in 30" :key="n">{{ n }}. Комплектность проверена.</p>
        </section>
        <B24FormField label="Комментарий"><B24Textarea v-model="draft" class="w-full" /></B24FormField>
      </div>
    </template>
    <template #footer>
      <B24Button label="Закрыть" @click="open = false" />
      <B24Button label="Применить" @click="saved = draft; open = false" />
    </template>
  </B24Slideover>
  <p class="[overflow-wrap:anywhere]">{{ saved }}</p>
</template>
```
