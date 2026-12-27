# Подключения и роли

пользовател правами интеграц подключен доступ ролей ролями роль инструкци roles

[#477](https://github.com/bx-shef/b24-ui/issues/477) [#478](https://github.com/bx-shef/b24-ui/issues/478)

## Композиция

SCREEN Быстрый выбор MCP в B24Popover отдельно от управления доступом. Библиотека ролей и мастер B24Modal с двумя шагами. B24Textarea для инструкции до 10000, B24Input для названия до 70 и описание до 150. Ограничения сценария, не значения по умолчанию.

## Поведение

Доступно ≠ подключено ≠ выбрано ≠ разрешено. Сервер проверяет права, локальный переключатель их не выдаёт. Показывать причину недоступности. Назад сохраняет инструкцию, отмена не меняет роль. После проверки сохранить один раз и вернуть фокус. На телефоне шаги последовательно.

## Приёмка

- Выбор MCP меняет права? → Нет
- Подключено значит выбрано? → Разные состояния
- Где проверять разрешение? → На сервере
- Как показать запрет? → Пояснить причину
- Где настраивать доступ? → Отдельный экран
- Первый шаг роли? → Инструкция до 10000
- Длина названия? → До 70
- Длина описания? → До 150
- Назад потеряет инструкцию? → Сохранить
- Что после отмены? → Прежняя роль

## Play

```vue
<script setup lang="ts">
import { ref } from 'vue'
const enabled = ref(false)
const instruction = ref('')
const name = ref('')
const description = ref('')
const step = ref(1)
const roles = ref(['Редактор'])
const selected = ref('Редактор')
const library = ref(new Map([['Редактор', { instruction: 'Проверь текст', description: 'Проверка' }]]))
const open = ref(false)
function save() {
  const title = name.value.trim()
  if (!title || roles.value.includes(title)) return
  library.value.set(title, { instruction: instruction.value, description: description.value })
  roles.value.push(title)
  selected.value = title
  instruction.value = name.value = description.value = ''
  open.value = false
}
</script>

<template>
  <div class="flex flex-wrap gap-3 p-3">
    <B24Popover>
      <B24Button label="Подключения" />
      <template #content>
        <div class="p-3">
          <B24Switch v-model="enabled" label="Документы" />
          <B24Switch disabled label="Почта · нет доступа" />
        </div>
      </template>
    </B24Popover>
    <select v-model="selected" aria-label="Библиотека ролей">
      <option v-for="role in roles" :key="role">{{ role }}</option>
    </select>
    <p class="w-full wrap-anywhere">{{ library.get(selected)?.description }} · {{ library.get(selected)?.instruction }}</p>
    <B24Modal v-model:open="open" :title="'Новая роль · шаг ' + step">
      <B24Button label="Добавить роль" @click="step = 1" />
      <template #body>
        <B24Textarea v-if="step === 1" v-model="instruction" aria-label="Инструкция" placeholder="Инструкция" :maxlength="10000" />
        <div v-else class="space-y-2">
          <B24Input v-model="name" aria-label="Название" placeholder="Название" :maxlength="70" />
          <B24Textarea v-model="description" aria-label="Описание" placeholder="Описание" :maxlength="150" />
          <p v-if="roles.includes(name.trim())" role="alert">Название занято</p>
        </div>
      </template>
      <template #footer>
        <B24Button v-if="step === 1" :disabled="!instruction.trim()" label="Далее" @click="step++" />
        <template v-else>
          <B24Button label="Назад" @click="step--" />
          <B24Button :disabled="!name.trim() || roles.includes(name.trim())" label="Сохранить" @click="save" />
        </template>
      </template>
    </B24Modal>
  </div>
</template>
```
