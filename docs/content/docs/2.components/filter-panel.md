---
title: FilterPanel
description: Поиск и фильтрация списка с черновиком условий, шаблонами и сохранением состояния.
category: filter
keywords:
  - фильтр
  - поиск
  - пресеты
  - FilterSnapshot
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/FilterPanel.vue
---

[Фильтрация — общий пример сделок и компаний](/docs/components/filter/#demo)

## Использование :badge{label="Soon" class="align-text-top"} {#usage}

Введите текст в строку поиска. По умолчанию через 500 мс после последнего ввода панель отправит событие `apply`. Enter в поиске отправляет его сразу. Приложение само загружает данные. Чтобы уточнить условия, откройте фильтр, выберите оператор, введите значение и нажмите «Найти». На узком экране откроется диалог. Escape отменяет неподтверждённые значения. Уже выполненный поиск и отдельно сохранённый порядок полей останутся.

«Сбросить» очищает условия, поиск и выбранный шаблон. Чтобы вернуть исходный набор полей, нажмите «Вернуть поля по умолчанию». Для снятия отдельного условия удалите его метку в [строке поиска](/docs/components/filter-trigger).

В Nuxt компоненты доступны с префиксом `B24`. Для явного импорта используйте пути пакета.

```ts
import B24FilterPanel from '@bxshefby/b24ui-nuxt/components/FilterPanel.vue'
import B24FilterField from '@bxshefby/b24ui-nuxt/components/FilterField.vue'
import type { FieldSchema, FilterSnapshot } from '@bxshefby/b24ui-nuxt'
```

### Простейший фильтр {#simple}

Панель редактирует копию снимка. В слоте `field` подключите [редактор условия](/docs/components/filter-field). Передайте в `modelValue` результат `apply`. У панели нет события `update:modelValue`, поэтому одного `v-model` недостаточно.

::component-example
---
name: 'filter-simple-example'
collapse: true
---
::

Для отбора только по полям передайте `:searchable="false"`. Кнопка «Фильтр» открывает условия без строки поиска. Кнопка подтверждения в этом режиме называется «Применить». Скрытый поиск по умолчанию исключается из снимка. Если включить `preserveSearchOnDisable`, текст останется видимым в отдельной метке.

## Примеры {#examples}

### Инициализация из JSON {#json}

Передавайте `applied` и `visibleFields`, при необходимости добавьте `search` и `presetId`. Утилита `createFilterSnapshot` строит подписи заново. Для именованного фильтра передайте актуальный `FilterPreset` третьим аргументом. Ошибку чтения внешних данных обработайте до запроса строк. Не заменяйте повреждённые ограничения пустым запросом.

::component-example
---
name: 'filter-json-example'
collapse: true
---
::

### Управление через публичные методы {#methods}

Получите ссылку после монтирования. `setValues` меняет черновик. Вызовите `apply` после успешной установки.

::component-example
---
name: 'filter-methods-example'
collapse: true
---
::

### Фильтр и B24Table {#table}

Введите «чай» в верхней строке. Останутся два заказа. В поле «Количество от» укажите 3 и нажмите «Найти». Останется только чёрный чай. Очистите число и примените фильтр снова. Оба заказа с чаем вернутся, поскольку текст поиска сохранился. Пример поддерживает одно числовое условие с оператором `>=`. [Таблица](/docs/components/table) получает отобранные строки. При серверной загрузке сбрасывайте `pageIndex` на ноль, отменяйте предыдущий запрос и игнорируйте его запоздалый ответ.

::component-example
---
name: 'filter-table-example'
collapse: true
---
::

### Фильтр без таблицы {#cards}

Тот же снимок подходит для карточек, канбана или счётчика. Введите «ка», затем удалите текст.

::component-example
---
name: 'filter-cards-example'
collapse: true
---
::

### Пользовательский провайдер {#provider}

Для строк списка реализуйте `FilterDataSource<Row>`. Пример поддерживает один набор заказов и оператор `contains`. Введите «чай». Сравните результат `list` и общее количество из `count`. Число возвращается строкой, `null` означает неизвестное количество.

::component-example
---
name: 'filter-source-example'
collapse: true
---
::

Методы `listDatasets(context, signal)` и `getSchema(datasetId, signal)` описывают доступные наборы и поля. Для перечислений реализуйте `listOptions(field, query, signal)` с постраничным ответом. В примере перечислений нет. В приложении проверяйте всю область доступа, ограничения выдачи, поля и сортировку до чтения данных.

Этот `EntityProvider` ищет среди трёх вымышленных компаний. Откройте [селектор](/docs/components/entity-selector) и введите «юг». В сетевом адаптере передавайте `signal` запросу и проверяйте права для каждой страницы.

::component-example
---
name: 'filter-provider-example'
collapse: true
---
::

### Сохранение в localStorage {#local-storage}

Примените запрос, нажмите «Сохранить», измените запрос и выберите «Загрузить». Сохраняется применённый снимок. Запись останется в профиле браузера до удаления. Используйте тестовые слова без персональных данных.

::component-example
---
name: 'filter-local-example'
collapse: true
---
::

### Внешнее асинхронное хранилище {#async-storage}

Пример подключает Cache Storage к `createFilterStorage` в защищённом контексте браузера. Данные остаются на устройстве. Для синхронизации между устройствами замените тело `getItem`, `setItem` и `removeItem` вызовами своего сервиса. Проверяйте формат записи и права на сервере.

::component-example
---
name: 'filter-external-example'
collapse: true
---
::

### Подключение Битрикс24 через JS SDK {#sdk}

Соберём страницу `/deals`. Введите «Сервис», задайте «Сумма от» равной 1000 и нажмите «Найти». Панель передаст снимок в `apply`, а `listDeals` запросит у CRM первую страницу с фильтром `{ '%title': 'Сервис', '>=opportunity': 1000 }`. В таблицу попадут только доступные пользователю сделки. Без портала используйте [интерактивный пример с массивом](/docs/components/filter/#integration).

#### Подготовка проекта {#sdk-setup}

В npm-пакете B24 UI 3.2.0 фильтров ещё нет. До выхода версии с фильтрами соберите локальный архив из [исходников UI](https://github.com/bx-shef/b24-ui). Понадобятся Node.js 24.24.0 и pnpm 12.30.1. В новом каталоге выполните команды ниже. Версия в имени архива до релиза может совпадать с 3.2.0.

```bash
git clone https://github.com/bx-shef/b24-ui.git
cd b24-ui
pnpm install --frozen-lockfile
pnpm exec nuxt-module-build build --stub
pnpm exec nuxt-module-build prepare
pnpm run build
pnpm pack --ignore-scripts --pack-destination ..
cd ..
mkdir deals && cd deals
echo '{"private":true,"type":"module"}' > package.json
printf 'allowBuilds:\n  esbuild: false\n  vue-demi: false\n' > pnpm-workspace.yaml
pnpm add ../bxshefby-b24ui-nuxt-*.tgz @bxshefby/b24jssdk@3.9.0 nuxt@4.7.1 vue@3.5.48 vue-router@5.7.6 tailwindcss@4.3.5
```

Для нового проекта команды выше задают те же ограничения на скрипты установки, что и в репозитории UI. В существующем проекте сохраните его политику. Если pnpm сообщает о минимальном возрасте пакета, дождитесь окончания этого срока.

Сохраните следующие шесть файлов относительно `deals/`. Если в проекте уже есть `B24App`, оставьте одну обёртку в корне. В этом приложении внутри iframe `ClientOnly` выводит текст загрузки на сервере, а страницу с адаптивной панелью монтирует в браузере.

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  compatibilityDate: '2026-01-01',
  modules: ['@bxshefby/b24ui-nuxt'],
  css: ['~/assets/main.css']
})
```

```css [app/assets/main.css]
@import "tailwindcss";
@import "@bxshefby/b24ui-nuxt";
```

```vue [app/app.vue]
<template>
  <B24App>
    <ClientOnly fallback="Загружаем приложение…">
      <NuxtPage />
    </ClientOnly>
  </B24App>
</template>
```

#### Запрос к CRM {#sdk-request}

Для порталов с REST v2 используем [crm.item.list](https://apidocs.bitrix24.ru/api-reference/crm/universal/crm-item-list.html) и `entityTypeId: 2`. Метод поддерживает поиск подстроки через `%title` без дополнительных знаков процента в значении. Сумма сравнивается без пересчёта валют. При разных валютах учитывайте это при интерпретации результата. `call.make` сохраняет переданные `order` и `start`.

Форма разрешает одну нижнюю границу. Проверяем имя, оператор, тип и диапазон до вызова SDK. Ноль допустим. Незнакомое условие останавливает запрос, иначе пользователь мог бы получить более широкую выборку.

```ts [app/services/deals.ts]
import type { B24Frame, B24Hook } from '@bxshefby/b24jssdk'
import type { FilterSnapshot } from '@bxshefby/b24ui-nuxt'

export interface Deal {
  id: number
  title: string
  opportunity: number | string
  currencyId: string
}

// Эта страница поддерживает только поиск по названию и нижнюю границу суммы.
export function dealFilter(snapshot: FilterSnapshot) {
  const filter: Record<string, string | number> = {}
  const text = snapshot.search?.trim()
  if (text) filter['%title'] = text
  const { logic, conditions } = snapshot.applied
  if (logic !== 'and' || conditions.length > 1) throw new Error('Unsupported group')
  for (const item of conditions) {
    if (!('field' in item) || item.field !== 'deal.amount' || item.operator !== '>='
      || typeof item.value !== 'number' || !Number.isFinite(item.value) || item.value < 0) {
      throw new Error('Unsupported condition')
    }
    filter['>=opportunity'] = item.value
  }
  return filter
}

export async function listDeals(
  client: B24Frame | B24Hook, snapshot: FilterSnapshot,
  start: number, descending: boolean, signal: AbortSignal
) {
  const response = await client.actions.v2.call.make<{ items: Deal[] }>({
    method: 'crm.item.list',
    params: {
      entityTypeId: 2,
      select: ['id', 'title', 'opportunity', 'currencyId'],
      order: { id: descending ? 'DESC' : 'ASC' },
      filter: dealFilter(snapshot),
      start
    },
    requestId: 'deals-page',
    signal
  })
  const items = response.getData()?.result?.items
  if (!response.isSuccess || !Array.isArray(items)) throw new Error('CRM list failed')
  const count = response.getTotal()
  const total = Number.isSafeInteger(count) && count > 0 ? count : null
  return { items, more: response.isMore(), total }
}
```

SDK 3.9.0 возвращает строки в `getData()?.result.items`. Метод `getTotal()` может вернуть 0 и при отсутствии итога. Поэтому отдельно показываем размер страницы, а при неоднозначном нуле оставляем общий итог неизвестным. Переход вперёд зависит от `isMore()`. У этого метода CRM шаг `start` фиксирован — 50 записей.

#### Состояние и страница {#sdk-page}

Новый снимок и смена сортировки возвращают на первую страницу. Перед загрузкой очищаем старые строки и итог. Проверка `signal.aborted` после каждого ожидания защищает и от позднего ответа, и от снятия индикатора загрузки предыдущим запросом.

```ts [app/composables/useDeals.ts]
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import type { FilterSnapshot } from '@bxshefby/b24ui-nuxt'
import type { Deal } from '../services/deals'
import { listDeals } from '../services/deals'

export function useDeals(defaults: FilterSnapshot) {
  const current = shallowRef(defaults)
  const rows = shallowRef<Deal[]>([])
  const loading = ref(true)
  const failed = ref(false)
  const start = ref(0)
  const total = ref<number | null>(null)
  const descending = ref(true)
  const more = ref(false)
  let active: AbortController | undefined

  async function load(offset: number) {
    active?.abort()
    active = new AbortController()
    const { signal } = active
    const snapshot = current.value
    start.value = offset
    loading.value = true
    failed.value = more.value = false
    rows.value = []
    total.value = null
    try {
      if (window.parent === window) throw new Error('Frame required')
      const { initializeB24Frame } = await import('@bxshefby/b24jssdk')
      const client = await initializeB24Frame()
      if (signal.aborted) return
      const result = await listDeals(client, snapshot, offset, descending.value, signal)
      if (signal.aborted) return
      rows.value = result.items
      more.value = result.more
      total.value = result.total
    } catch {
      if (!signal.aborted) failed.value = true
    } finally {
      if (!signal.aborted) loading.value = false
    }
  }

  function apply(snapshot: FilterSnapshot) {
    current.value = snapshot
    return load(0)
  }

  function sort() {
    descending.value = !descending.value
    return load(0)
  }

  onMounted(() => load(0))
  onBeforeUnmount(() => active?.abort())
  return { current, rows, loading, failed, start, more, total, descending, apply, load, sort }
}
```

```vue [app/pages/deals.vue]
<script setup lang="ts">
import type { FieldSchema, FilterSnapshot } from '@bxshefby/b24ui-nuxt'
import { useDeals } from '../composables/useDeals'

const rights = { filterable: true, displayable: true, sortable: false, editable: false }
const fields: FieldSchema[] = [{
  key: 'deal.amount', name: 'opportunity', title: 'Сумма от', type: 'number',
  multiple: false, operators: ['>='], validation: { min: 0 },
  capabilities: rights, permissions: rights
}]
const defaults: FilterSnapshot = {
  applied: { logic: 'and', conditions: [] },
  visibleFields: ['deal.amount'], summary: { tokens: [] }
}
const columns = [
  { accessorKey: 'id', header: 'ID' },
  { accessorKey: 'title', header: 'Сделка' },
  { accessorKey: 'opportunity', header: 'Сумма' },
  { accessorKey: 'currencyId', header: 'Валюта' }
]
const { current, rows, loading, failed, start, more, total, descending, apply, load, sort } = useDeals(defaults)
</script>

<template>
  <main class="space-y-4 p-4">
    <h1>Сделки</h1>
    <B24FilterPanel :model-value="current" :defaults="defaults" :fields="fields" @apply="apply">
      <template #field="{ field, condition, update, invalid }">
        <B24FilterField :field="field" :model-value="condition" @update:model-value="update" @invalid="invalid" />
      </template>
    </B24FilterPanel>
    <B24Button :label="descending ? 'ID по убыванию' : 'ID по возрастанию'" @click="sort" />
    <p v-if="loading" role="status">Загружаем сделки…</p>
    <div v-else-if="failed" role="alert">
      Не удалось загрузить сделки. Проверьте подключение к Битрикс24 и доступ к CRM.
      <B24Button label="Повторить" @click="load(start)" />
    </div>
    <template v-else>
      <p role="status">На странице — {{ rows.length }}. Всего — {{ total ?? 'неизвестно' }}</p>
      <B24Table v-if="rows.length" :data="rows" :columns="columns" />
      <p v-else>На этой странице нет сделок.</p>
    </template>
    <nav aria-label="Страницы сделок" class="flex flex-wrap items-center gap-2">
      <B24Button label="Назад" :disabled="loading || start === 0" @click="load(Math.max(0, start - 50))" />
      <span aria-live="polite">Страница {{ start / 50 + 1 }}</span>
      <B24Button label="Далее" :disabled="loading || !more" @click="load(start + 50)" />
    </nav>
  </main>
</template>
```

#### Запуск во фрейме {#sdk-frame}

1. Запустите `pnpm exec nuxt dev`. Для тестового приложения настройте HTTPS-доступ к странице `/deals`. При необходимости добавьте только домен своего туннеля в `vite.server.allowedHosts` в `nuxt.config.ts`.
2. Установите приложение на разрешённом тестовом портале с областью `crm`. Укажите HTTPS-адрес страницы как адрес приложения. Пользователю нужны права на чтение сделок. Откройте приложение из Битрикс24. В отдельной вкладке пример покажет ошибку подключения.
3. После монтирования [initializeB24Frame](https://b24-js-sdk.bx-shef.by/docs/entry-points/frame-initialize-b24-frame) получает авторизацию от родительского окна. Если клиент уже создан плагином приложения, используйте его. SDK разделяет клиент между вызовами. При уходе со страницы отменяйте только её запросы. Завершайте общий клиент через `destroy()` при остановке приложения.
4. Проверьте сумму 0, пустую выборку и возврат с другой страницы после изменения суммы. При сбое нажмите «Повторить» — сохранятся снимок и смещение.

**Vue и Vite.** Выполните [установку для Vue](/docs/getting-started/installation/vue/) с тем же архивом UI и SDK. В `vite.config.ts` после `vue()` подключите плагин из `@bxshefby/b24ui-nuxt/vite`. В `src/main.ts` импортируйте CSS и зарегистрируйте `@bxshefby/b24ui-nuxt/vue-plugin` через `app.use`. Скопируйте `pages`, `composables` и `services` из `app` в `src` без изменения относительных импортов. В `App.vue` импортируйте `Deals` из `./pages/deals.vue` и выведите `<B24App><Deals /></B24App>`. Для такого варианта адрес приложения ведёт на корень Vite.

#### Серверный вариант с B24Hook {#sdk-hook}

В серверном обработчике после проверки пользователя, портала и разрешений можно передать в тот же `listDeals` клиент вебхука. Храните адрес только в серверной переменной окружения. Вебхук работает с правами владельца. Ограничьте доступ к результатам на сервере и не передавайте клиенту адрес, объект SDK или исходные ошибки.

```ts [server/utils/hookDeals.ts]
import { B24Hook } from '@bxshefby/b24jssdk'
import type { FilterSnapshot } from '@bxshefby/b24ui-nuxt'
import { listDeals } from '../../app/services/deals'

export function firstPage(snapshot: FilterSnapshot, signal: AbortSignal) {
  const url = process.env.B24_WEBHOOK
  if (!url) throw new Error('Вебхук не настроен')
  return listDeals(B24Hook.fromWebhookUrl(url), snapshot, 0, true, signal)
}
```

#### Несколько источников и пресеты {#sdk-provider}

- **Методы и схема.** Развитие `crm.item.list` остановлено. Для нового проекта проверьте поддержку REST v3 на портале. В [проекте рецепта SDK для сделок и компаний (PR #357)](https://github.com/bx-shef/b24-js-sdk/pull/357/files) `fieldList` читает метаданные, а `listWithCount` отправляет `list` и `aggregate` одним batch с общим фильтром. Там используются тройки поля, оператора и значения, `limit` и `offset`. Результат содержит `items` и строку `count`. Ошибка одной команды означает ошибку всей операции.
- **Пользовательские поля.** В v2 запросите `crm.item.fields` с тем же `entityTypeId`. Берите имя и тип из ответа текущего портала. Сопоставьте ключ UI с именем REST явно. Учитывайте множественность, варианты списка и права. Для v3 дополнительно проверяйте `filterable` и `sortable`. Поддержку конкретного оператора подтвердите контрольной выборкой.
- **Связи.** Для [EntitySelector](/docs/components/entity-selector/) подключите постраничный поиск разрешённых сотрудников, контактов и компаний. Например, через `user.get` с соответствующим доступом и `crm.item.list` с типами 3 и 4. Передавайте идентификаторы в разрешённые поля связи, подписи восстанавливайте с учётом текущих прав.
- **Личные фильтры.** В [адаптере хранения](#async-storage) используйте `await client.options.userSet(key, JSON.stringify(preset))` и `client.options.userGet(key)` у B24Frame. При отсутствии ключа `userGet` выбрасывает исключение. Обработайте его и проверьте формат и схему записи перед восстановлением. В SDK 3.9.0, если родительское окно не передало `USER_OPTIONS` при инициализации, даже первый вызов `userSet` может завершиться ошибкой. Оберните запись в `try/catch`. Подтверждайте сохранение только после успешного `await`. При отказе оставьте черновик и предложите повторить запись или сохранить его в личном хранилище на сервере. Разделяйте ключи по порталу, установке, пользователю, контексту, источнику, версии схемы и фильтру. Не сохраняйте секреты. Для контроля конфликтов между вкладками нужен сервер с проверкой версии.
- **Смена источника.** Отмените запрос, очистите строки и счётчик, загрузите новую схему и пересоздайте панель с новым `key`. Проверьте все условия, выбранные колонки и сортировку. Заблокируйте несовместимый пресет до исправления. При переходе к [универсальному провайдеру](#provider) явно преобразуйте `search` в разрешённое условие — у `Query` нет отдельного поля поиска.

### Настройка колонок {#columns}

Откройте [каталог](/docs/components/field-catalog-dialog), добавьте город, переместите его выше названия и подтвердите выбор. В `columns` используйте право показа. Набор столбцов таблицы и поля формы фильтрации можно менять независимо.

::component-example
---
name: 'filter-columns-example'
collapse: true
---
::

### Несколько независимых фильтров {#independent}

У каждого списка свой `ref`. При сохранении в одной области назначьте разные `filterId`. Измените поиск в заказах и проверьте, что поставщики сохранили свой запрос.

::component-example
---
name: 'filter-independent-example'
collapse: true
---
::

### Восстановление последнего состояния {#restore}

Примените запрос и обновите страницу. Загрузка начинается в `onMounted`, поэтому браузерное хранилище не требуется при серверном рендеринге. «Удалить запись» вернёт исходный снимок.

::component-example
---
name: 'filter-restore-example'
collapse: true
---
::

`resolveFilterView` выбирает первый доступный вариант в порядке `explicit`, результат `load()`, `initial`, `pinned`, `defaults`. Отсутствующая запись возвращает `null`. Ошибка чтения прерывает восстановление. Предложите повторить загрузку или явно удалить запись.

- `createFilterStorage(localStorage).view` хранит `ViewState` со снимком без `summary`, сортировкой и размером страницы. Исключите частный текст и чувствительные значения перед записью.
- `layout` хранит `LayoutState` с `visibleFields` и `select`. Ключ обоих хранилищ учитывает `memberId`, `install`, `user`, `context`, `dataset`, `revision` и `filterId`.
- При смене [источника](/docs/components/dataset-selector) или прав отмените запросы, очистите старые данные, пересоздайте панель с новым `key`. Проверьте поля, сортировку, размер страницы и доступность шаблона до показа записей.

## API {#api}

### Свойства {#props}

| Свойство | Тип | Назначение |
| --- | --- | --- |
| `modelValue` | `FilterSnapshot` | Обязательный применённый снимок. Внешняя замена отменяет черновик. |
| `defaults` | `FilterSnapshot` | Обязательные исходные настройки полей. |
| `fields` | `FieldSchema[]` | Обязательная схема. Для поиска без полей передайте пустой массив. |
| `searchable` | `boolean` | Показывать строку поиска. По умолчанию включено. |
| `preserveSearchOnDisable` | `boolean` | При отключённом поиске сохранять текст в `getValues()` и `apply`. По умолчанию выключено. Условия по полям сохраняются всегда. |
| `searchDelay` | `number` или `false` | Задержка в мс, по умолчанию 500. `false` включает ручную отправку. |
| `searchField`, `searchOperator` | `FieldKey`, `FilterOperator` | Поиск как условие по полю. Оператор по умолчанию `contains`. Без поля текст передаётся отдельно в `search`. |
| `presets`, `persistedPreset` | `FilterPreset[]`, `FilterPreset` | Доступные шаблоны и подтверждённая версия текущего. |
| `inlinePreset` | `boolean` | Разрешает править простую группу И шаблона с уникальными полями в редакторах. |
| `validateCustomCondition` | `(field: FieldSchema, condition: FilterCondition) => boolean` | Проверка объявленной в схеме операции за пределами встроенного редактора. |
| `disabled`, `loading`, `error` | `boolean`, `boolean`, `string` | Блокируют применение. При загрузке и отключении нельзя открыть панель. |

### События {#events}

| Событие | Аргументы и действие |
| --- | --- |
| `show`, `cancel` | Без аргументов. Открытие и отмена открытой панели. |
| `blur` | Причина закрытия `cancel`, `apply`, `clear` или `external`. |
| `search-input` | Введённый текст `string`. Автопоиск использует применённые условия и сохраняет незавершённые правки отдельно. |
| `before-apply` | `FilterSnapshot` и действие `apply` или `clear`. Это уведомление без права вето. |
| `clear` | `FilterSnapshot` после сброса. Для загрузки строк достаточно подписки на `apply`. |
| `apply` | `FilterSnapshot` и `0` для первой страницы. |
| `update:visibleFields` | `FieldKey[]` для сохранения состава и порядка отдельно от значений. |
| `preset-select` | `id: string` при выборе шаблона в черновике. |

### Слоты {#slots}

Тип `FilterPanelSlots` экспортируется из пакета. Все три слота также получают `b24ui` с функциями темы.

- `field` передаёт `field`, `condition`, `update(condition?)` и `invalid(reason?)`. Передайте обе функции редактору, чтобы ошибка ввода блокировала применение.
- `catalog` передаёт `visibleFields` и `setFields(keys)` для выбора полей.
- `presets` передаёт `draft`, `select(preset)`, `replace(snapshot)`, `invalid`, `detachPreset()` и `persistedPreset` для [списка шаблонов](/docs/components/preset-list).

### Публичные методы {#expose}

| Метод | Результат |
| --- | --- |
| `open()`, `close()` | Открыть панель или отменить черновик. |
| `getValues()` | Независимая копия черновика типа `FilterSnapshot`. |
| `setValues(snapshot)` | Заменить черновик. Возвращает `boolean`. |
| `setPreset(id)` | Выбрать по строковому ID из `presets`. Возвращает `boolean`. |
| `extendFilter(conditions)` | Обновить поля из `FilterCondition[]`. Возвращает `boolean`. |
| `apply()` | Применить допустимый черновик. Отследите успех через `apply`. |
| `reset({ keepSearch: true })` | Сбросить и применить с сохранением текста. Без аргумента очищает и поиск. |

### Ограничения и частые ошибки {#limitations}

`FilterGroup` содержит `logic` со значением `and` или `or` и массив `conditions` из групп и условий. Условие содержит `field`, `operator` и `value`. Для шаблона первая группа внутри корневого `and` хранит условия шаблона. Метки `summary.tokens` служат для показа. Запрос стройте по `applied` и `search`.

Ключ поля непрозрачен. Не получайте REST-имя разбиением ключа по точке. Сверяйте операторы с `field.operators`, доступность с `capabilities` и `permissions`. Обязательные серверные ограничения применяйте при каждом запросе, включая сброс. Если метод вернул `false`, проверьте блокировку панели, доступность полей и форму снимка.

## Тема {#theme}

Передайте `class` для корневого элемента. Через `b24ui` можно изменить расстояние между полями. В примере `bindings` содержит свойства компонента из раздела [«Использование»](#usage).

```vue
<B24FilterPanel
  v-bind="bindings"
  class="min-w-0"
  :b24ui="{ fields: 'space-y-3' }"
/>
```

:component-theme
