# Лимиты и уведомления

лимит квот B24Progress уведомлен B24Toast остаток limits

[#472](https://github.com/bx-shef/b24-ui/issues/472) [#484](https://github.com/bx-shef/b24-ui/issues/484)

## Композиция

SCREEN Различать остаток за 5 часов, неделю и месяц. B24Chip с text на кнопке, B24Popover с деталями. REPO B24Progress линейный, modelValue и max (без max шкала до 100), нет circular. Для кольца нужен SVG/CSS с role="progressbar", доступным именем и значением. B24App и useToast().add с avatar, description, actions и закрытием для отдельного уведомления.

## Поведение

Раскрыть период → увидеть остаток и сброс → свернуть. null означает неизвестно, 0 означает исчерпан. При перерасходе ограничить индикатор и явно написать величину. Уведомление не забирает фокус, действие доступно с клавиатуры и не теряется при исчезновении.

## Приёмка

- Сколько периодов? → 5 часов, неделя и месяц
- Как подписать Chip? → text
- Чему равен null? → Неизвестно
- Что значит остаток ноль? → Исчерпан
- Как показать перерасход? → Ограничить шкалу, дать число
- Есть circular? → Отдельная реализация
- Как озвучить кольцо? → Имя, роль и значение
- Как показать автора в тосте? → avatar
- Где действия тоста? → actions
- Забрать фокус в тост? → Сохранить фокус

## Play

```vue
<script setup lang="ts">
import { ref } from 'vue'
const toast = useToast()
const periods = [{ name: '5 часов', left: 74 }, { name: 'Неделя', left: 0 }, { name: 'Месяц', left: null }]
const read = ref(false)
function notify() {
  toast.add({ title: 'Анна', avatar: { alt: 'Анна' }, description: 'Отчёт готов', actions: [{ label: 'Прочитано', onClick: () => { read.value = true } }] })
}
</script>

<template>
  <div class="flex flex-wrap gap-3 p-3">
    <B24Popover>
      <B24Button label="Лимиты · 74%" />
      <template #content>
        <div class="w-64 max-w-[90vw] p-3 space-y-3">
          <details v-for="item in periods" :key="item.name">
            <summary>{{ item.name }} · {{ item.left === null ? 'неизвестно' : item.left + '%' }}</summary>
            <div v-if="item.left !== null" role="progressbar" :aria-valuenow="item.left" :aria-label="'Остаток за период ' + item.name">
              <B24Progress :model-value="item.left" :max="100" aria-hidden="true" />
            </div>
            <p v-if="item.left === 0">Исчерпан</p>
          </details>
        </div>
      </template>
    </B24Popover>
    <B24Button label="Уведомить" @click="notify" />
    <B24Button :disabled="read" :label="read ? 'Прочитано' : 'Отметить прочитанным'" @click="read = true" />
  </div>
</template>
```
