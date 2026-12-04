# Панель сведений (информационное боковое меню)

Собирает боковую панель сведений о сущности в стиле Bitrix24 из стандартных компонентов.
Применяйте, когда нужна информационная боковая панель с метаданными сущности, настройками и разделами содержимого рядом с основным видом.

## Когда применять

- Боковая панель сведений о канале или группе чата (участники, настройки звука, медиа, задачи)
- Панель карточки записи CRM (контакты, активность, связанные сделки)
- Любая панель «об этом элементе» с переключаемыми настройками и сгруппированными разделами

## Ключевые решения

| Задача | Решение |
|---|---|
| Квадратный аватар канала или сущности | `B24Avatar` with `:b24ui="{ root: 'rounded-xl' }"` переопределяет `rounded-full` |
| Строка участников с переполнением | `B24AvatarGroup :max="N"` — добавьте один лишний дочерний элемент, чтобы показать счётчик `+1` |
| Строка с переключателем и иконкой (доступность) | `B24Switch label="..."` + переопределение `b24ui` для иконки слева |
| Числовой бейдж-счётчик | `B24Badge square` справа в информационной строке |
| Пустое состояние раздела | `B24Empty color="air-tertiary" :b24ui="{ root: 'ring-0 rounded-none' }"` |
| Разделители разделов | `divide-y divide-default` в теле `B24Card` через пропс `b24ui` |

## Полный пример

```vue
<script setup lang="ts">

const soundEnabled = ref(true)
const autoDeleteEnabled = ref(false)
</script>

<template>
  <!-- max-w-xs (320px) — обычная ширина свёрнутой панели сведений -->
  <B24Card
    class="w-full max-w-xs overflow-hidden"
    :b24ui="{ body: 'p-0 flex flex-col gap-0 divide-y divide-default' }"
  >
    <!-- Шапка: квадратный аватар, название и группа участников -->
    <div class="flex flex-col items-center gap-3 px-4 py-6 text-center">
      <B24Avatar
        src="/avatar/employee.png"
        alt="Отдел продаж"
        size="3xl"
        :b24ui="{ root: 'rounded-xl' }"
      />
      <div>
        <p class="font-semibold text-label">
          Sales Department
        </p>
        <p class="text-description text-sm">
          Channel
        </p>
      </div>

      <!-- :max="4" при 5 дочерних элементах намеренно показывает счётчик переполнения +1 -->
      <div class="flex items-center gap-2">
        <B24AvatarGroup :max="4" size="xs">
          <B24Avatar src="/avatar/employee.png" alt="Иван Петров" />
          <B24Avatar src="/avatar/assistant.png" alt="Ирина Смирнова" />
          <B24Avatar src="/avatar/employee.png" alt="Борис Иванов" />
          <B24Avatar src="/avatar/assistant.png" alt="Анна Белова" />
          <B24Avatar alt="Сергей Дмитриев" />
        </B24AvatarGroup>
        <B24Button icon="i-bx24-crm-person-plus-2" label="Добавить" color="air-secondary-accent-2" size="xs" />
      </div>
    </div>

    <!-- Строки с переключателями: иконка снаружи, пропс label у B24Switch связывает переключатель с текстом для доступности -->
    <div class="py-1">
      <div class="flex items-center gap-3 px-4 py-2.5">
        <B24Icon name="i-bx24-main-bell" class="size-5 shrink-0 text-description" aria-hidden="true" />
        <B24Switch
          v-model="soundEnabled"
          label="Звук"
          :b24ui="{
            root: 'flex-1 flex-row-reverse justify-between items-center',
            wrapper: 'ms-0'
          }"
        />
      </div>
      <div class="px-4 py-2.5">
        <div class="flex items-center gap-3">
          <B24Icon name="i-bx24-outline-clock" class="size-5 shrink-0 text-description" aria-hidden="true" />
          <B24Switch
            v-model="autoDeleteEnabled"
            label="Автоудаление сообщений"
            :b24ui="{
              root: 'flex-1 flex-row-reverse justify-between items-center',
              wrapper: 'ms-0'
            }"
          />
        </div>
        <!-- невидимая распорка (size-5 + gap-3) выравнивает описание под подписью -->
        <div class="flex gap-3">
          <span class="size-5 shrink-0" />
          <p class="text-xs text-dimmed mt-1">
            {{ autoDeleteEnabled ? 'Сообщения удаляются через 7 дней' : 'Выключено' }}
          </p>
        </div>
      </div>
    </div>

    <!-- Информационные строки: иконка, подпись и необязательный бейдж-счётчик -->
    <div class="py-1">
      <div class="flex items-center gap-3 px-4 py-2.5">
        <B24Icon name="i-bx24-common-b24-user-group" class="size-5 shrink-0 text-description" aria-hidden="true" />
        <span class="flex-1 text-sm text-label">Групповой чат</span>
      </div>
      <div class="flex items-center gap-3 px-4 py-2.5">
        <B24Icon name="i-bx24-outline-ai-stars" class="size-5 shrink-0 text-description" aria-hidden="true" />
        <span class="flex-1 text-sm text-label">Избранное</span>
        <B24Badge :label="0" color="air-secondary-accent" size="xs" square />
      </div>
      <div class="flex items-center gap-3 px-4 py-2.5">
        <B24Icon name="i-bx24-outline-link" class="size-5 shrink-0 text-description" aria-hidden="true" />
        <span class="flex-1 text-sm text-label">Ссылки из сообщений</span>
        <B24Badge :label="18" color="air-secondary-accent" size="xs" square />
      </div>
    </div>

    <!-- Разделы содержимого: заголовок, необязательное действие и B24Empty для пустого состояния -->
    <div class="py-2">
      <h3 class="px-4 py-1 text-xs text-description font-semibold">Медиа и файлы</h3>
      <B24Empty
        icon="i-bx24-outline-image"
        title="Нет медиа и файлов"
        size="xs"
        color="air-tertiary"
        :b24ui="{ root: 'ring-0 rounded-none py-3' }"
      />
    </div>

    <div class="py-2">
      <div class="flex items-center justify-between px-4 py-1">
        <h3 class="text-xs text-description font-semibold">Задачи</h3>
        <B24Button icon="i-bx24-outline-plus-l" label="Добавить" color="air-secondary-accent-2" size="xs" />
      </div>
      <B24Empty
        icon="i-bx24-outline-task-list"
        title="Задач нет"
        size="xs"
        color="air-tertiary"
        :b24ui="{ root: 'ring-0 rounded-none py-3' }"
      />
    </div>

    <div class="py-2">
      <div class="flex items-center justify-between px-4 py-1">
        <h3 class="text-xs text-description font-semibold">Встречи</h3>
        <B24Button icon="i-bx24-outline-plus-l" label="Добавить" color="air-secondary-accent-2" size="xs" />
      </div>
      <B24Empty
        icon="i-bx24-outline-calendar"
        title="Встреч нет"
        size="xs"
        color="air-tertiary"
        :b24ui="{ root: 'ring-0 rounded-none py-3' }"
      />
    </div>
  </B24Card>
</template>
```

## Как устроена строка с переключателем

`B24Switch` с пропсом `label` создаёт настоящий `<label for="...">`, связанный с переключателем.
Переопределение `b24ui` меняет порядок во flex на обратный, и переключатель оказывается справа:

```vue
<B24Switch
  v-model="value"
  label="Звук"
  :b24ui="{
    root: 'flex-1 flex-row-reverse justify-between items-center',
    wrapper: 'ms-0'
  }"
/>
```

- `flex-row-reverse` — переключатель справа, подпись слева
- `justify-between` — разводит переключатель и подпись по краям
- `wrapper: 'ms-0'` — убирает отступ `ms-2` в начале, заданный по умолчанию

## Выравнивание описания под подписью

Чтобы выровнять строку описания под подписью (а не под иконкой), поставьте невидимую распорку шириной с иконку:

```vue
<div class="flex gap-3">
  <span class="size-5 shrink-0" /> <!-- по размеру иконки -->
  <p class="text-xs text-dimmed mt-1">Текст описания</p>
</div>
```
