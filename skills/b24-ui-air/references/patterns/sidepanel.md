# Панель правил

настро закреп sidepanel slideover B24Slideover панел правил сортиров карточек

[#433](https://github.com/bx-shef/b24-ui/issues/433) [#460](https://github.com/bx-shef/b24-ui/issues/460)

## Композиция

LIVE В портале при 768 px видна боковая полоса, при 767 исчезает. В 716 кнопки ещё слева, между 481 и 480 уходят наверх. Это измерения оболочки, не настройки библиотеки. REPO B24Slideover по умолчанию использует side="bottom". Для боковой панели явно задать side="right", управлять через v-model:open. При sheet=true (по умолчанию) ниже 768 CSS px доступного viewport (в том числе iframe) становится нижним листом, side игнорируется, экземпляр тот же. Заголовок и #footer вне прокручиваемого #body. Для короткой одноколоночной формы начните с ограничения ширины на десктопе (например, b24ui.content с md:max-w-xl). Таблице или двум колонкам оставьте место по содержимому. Нижний лист не сужайте. Карточки B24Card, B24Switch, подсказка B24Tooltip, выбор людей в B24Popover.

## Поведение

Просмотр → копия для правки → проверить → сохранить или отменить. Не менять оригинал до сохранения. Разделяйте явную отмену и случайное закрытие. До сброса изменённого ввода по Escape, крестику, фону или жесту сохраните черновик либо запросите подтверждение с безопасным отказом. Сначала Escape закрывает вложенный выбор и возвращает фокус, затем панель. Сортировка кнопками и сохранение по стабильному id, при смене ширины сохранить форму и прокрутку.

## Приёмка

- Что изменится при 767? → Нижний лист, без перемонтирования
- Что при 768? → Боковая панель. Для короткой формы измерить ширину, большой зазор до действий и пустое пространство. Сравнить с компактным вариантом и обосновать выбор
- У окна 1440, у iframe 390. Как открыть? → Учитывать iframe
- Куда делся side на телефоне? → Объяснить sheet
- Как отменить изменение? → Восстановить копию
- Как закрыть с несохранённым? → Проверить каждый выход с вводом. Отказ сохраняет данные и фокус, подтверждение не отправляет форму
- Где сохранить длинный список? → Доступный футер вне скролла, последнее поле видно над ним и введённое сохраняется при смене ширины
- Как выйти из выбора людей? → Escape и возврат фокуса
- Как сортировать без мыши? → Кнопки и стабильный id
- Дать кнопкам координаты портала? → Не переносить замеры оболочки. После правки повторить аудит на двух ширинах, исправить новые дефекты и перепроверить

## Play

```vue
<script setup lang="ts">
import { ref, computed } from 'vue'

const open = ref(false)
const edit = ref(false)
const confirmLoss = ref(false)
const saved = ref([{ id: 1, label: 'Проверка адреса', active: true }, { id: 2, label: 'Согласование', active: false }])
const draft = ref(saved.value.slice())
const dirty = computed(() => edit.value && JSON.stringify(saved.value) !== JSON.stringify(draft.value))

function close(value: boolean) {
  if (!value && dirty.value) {
    confirmLoss.value = true
    return
  }
  edit.value = false
  open.value = value
}
function cancel() {
  edit.value = confirmLoss.value = false
}
</script>

<template>
  <B24Slideover side="right" :open="open" title="Правила заказа" @update:open="close">
    <B24Button label="Открыть правила" />
    <template #body>
      <div class="space-y-3">
        <B24Card v-for="(item, index) in edit ? draft : saved" :key="item.id">
          <B24Switch v-model="item.active" :label="item.label" :disabled="!edit || confirmLoss" />
          <B24Button v-if="edit && index" :disabled="confirmLoss" :label="'Поднять «' + item.label + '»'" @click="draft.splice(index - 1, 0, ...draft.splice(index, 1))" />
        </B24Card>
      </div>
    </template>
    <template #footer>
      <div v-if="confirmLoss" class="flex flex-wrap gap-2">
        <p class="w-full" role="alert">Закрыть без сохранения?</p>
        <B24Button label="Продолжить" @click="confirmLoss = false" />
        <B24Button color="air-primary-alert" label="Сбросить" @click="cancel(); close(false)" />
      </div>
      <div v-else-if="edit" class="flex flex-wrap gap-2">
        <B24Button label="Сохранить" @click="saved = draft; cancel()" />
        <B24Button color="air-secondary-no-accent" label="Отменить" @click="cancel" />
      </div>
      <B24Button v-else label="Изменить" @click="draft = saved.map(item => ({ ...item })); edit = true" />
    </template>
  </B24Slideover>
</template>
```
