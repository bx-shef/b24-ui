---
title: PresetList
description: Выбор, копирование и настройка сохранённых фильтров.
category: filter
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/23174ff422b6e82c9cc906633e8ffa98ed2c1b37/src/runtime/components/PresetList.vue
---

[Фильтрация — общий пример сделок и компаний](/docs/components/filter/#presets)

## Использование :badge{label="Soon" class="align-text-top"} {#usage}

Добавьте список в слот `presets` [панели фильтра](/docs/components/filter-panel). Передайте `draft` из слота и вызовите `select` при выборе. Нажмите «Найти», чтобы применить шаблон. Через «Настроить фильтр» можно закрепить личный шаблон, переименовать или удалить его. В пределах одной области закрепляется один шаблон по умолчанию. Выбор другого шаблона для просмотра не меняет закрепление. Для системных и общих шаблонов доступность редактирования определяют права и обработчик `editPreset`. Меняйте порядок личных шаблонов перетаскиванием или сочетанием Alt со стрелкой вверх или вниз.

```ts
import B24PresetList from '@bxshefby/b24ui-nuxt/components/PresetList.vue'
import type { FilterPreset, FilterSnapshot, PresetScope } from '@bxshefby/b24ui-nuxt'
```

## Примеры {#examples}

Создайте шаблон пустого фильтра, выберите его и сохраните копию. В примере список живёт в памяти одной вкладки до обновления страницы.

::component-example
---
name: 'preset-list-basic-example'
collapse: true
---
::

### Выбранная версия {#selected-version}

Для личного фильтра запомните выбранную запись в `saved` и передайте её панели. Слот `presets` передаст тот же объект списку. При восстановлении загрузите запись из хранилища и проверьте её область и версию. Если список обновился во время редактирования, сохраните исходную ревизию до повторного выбора.

```vue
<B24FilterPanel v-bind="panelProps" :persisted-preset="saved" @apply="apply">
  <template #presets="{ draft, select, persistedPreset }">
    <B24PresetList
      :items="items"
      :scope="scope"
      :draft="draft"
      :persisted-preset="persistedPreset"
      @select="item => { saved = item; select(item) }"
    />
  </template>
</B24FilterPanel>
```

Здесь `saved` — `shallowRef<FilterPreset>()`. При отмене верните запись применённого фильтра. Без `persistedPreset` можно просматривать условия и сохранять копию. Если переданная версия отличается от версии в списке, выберите фильтр повторно или сохраните свои изменения отдельно. При записи хранилище должно проверять `expectedRevision`.

## API {#api}

### Свойства {#props}

| Свойство | Тип | Назначение |
| --- | --- | --- |
| `items` | `FilterPreset[]` | Обязательный список доступных шаблонов. |
| `scope` | `PresetScope` | Обязательная область, для записи укажите `kind: 'personal'`. |
| `draft` | `FilterSnapshot` | Обязательный черновик. Копия содержит условия и набор полей. |
| `persistedPreset` | `FilterPreset` | Подтверждённая версия выбранного шаблона. |
| `editPreset` | `(preset: FilterPreset) => void` | Открывает собственный редактор приложения. Для системного шаблона создавайте личную версию. |
| `loading`, `disabled`, `error` | `boolean`, `boolean`, `string` | Загрузка, блокировка, ошибка с возможностью повторить чтение. |

### События {#events}

- `select(preset)` выбирает `FilterPreset`. `save(preset, expectedRevision)` и `preset-save` сообщают об одной записи. Нулевая ревизия означает создание.
- `remove(preset)` и `preset-delete` сообщают об одном удалении. Подпишитесь на одно событие из каждой пары, иначе запрос выполнится дважды.
- `move(preset, targetIndex)` передаёт позицию в личном списке с нуля. `restore()` запрашивает исходный порядок со снятием закрепления. `reload()` повторяет загрузку.
- Слотов и публичных методов нет.

### Ограничения и частые ошибки {#limitations}

Список отбирает записи по области. Поле `scope.revision` обозначает версию схемы, а `preset.revision` хранит номер версии записи. При конфликте перечитайте список и предложите сохранить копию. Проверяйте `permissions.edit` и `permissions.delete` в хранилище. Управляйте `loading` до завершения записи и передайте обновлённые `items`. Для создания ID требуется `crypto.randomUUID()` в защищённом контексте.

Для постоянного хранилища реализуйте `PresetStore` с `list(scope, signal)`, `save(preset, expectedRevision)` и `remove(scope, id, expectedRevision)`. Локальный адаптер `createPresetStore` из `@bxshefby/b24ui-nuxt/utils` требует схему и явные списки допустимых названий и условий. Не сохраняйте произвольные поисковые строки и подписи связанных объектов.

## Тема {#theme}

Передайте `class` для корневого элемента. Через `b24ui` можно изменить начертание заголовков групп. В примере `bindings` содержит свойства компонента из раздела [«Использование»](#usage).

```vue
<B24PresetList
  v-bind="bindings"
  class="min-w-0"
  :b24ui="{ groupTitle: 'font-semibold' }"
/>
```

:component-theme
