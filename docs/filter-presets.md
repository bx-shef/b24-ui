# Сохранённые фильтры · локальный QA

## Проверка на странице /filter-source

Откройте [пример Nuxt](../playgrounds/nuxt/app/pages/filter-source.vue) на моках и выберите «Сделки». В «Сделках» четыре начальных фильтра, в «Компаниях» два. Все можно перемещать, редактировать и удалять. Включите настройку шестерёнкой. Булавка выбирает единственный фильтр по умолчанию, повторный клик снимает её, карандаш открывает редактор, крестик запрашивает подтверждение удаления.

1. Начните без выбранного пресета и с пустым поиском. В поле «Сумма» выберите `>=` и введите `100`. Редактор передаёт число. Нажмите «Сохранить фильтр» и введите «Проверка». Допустимы также «Мой фильтр» и «Крупные сделки».
2. Выберите «Проверка». Условие входит в группу пресета. Проверьте выборку после «Найти». Чтобы сохранить отдельную запись на основе выбранной, используйте «Сохранить копию».
3. Снова выберите «Проверка», добавьте тестового ответственного и скройте поле через каталог. Отмените изменения панели, откройте её и повторно выберите пресет. Условия по ответственному быть не должно. При явной записи хост оставляет у ссылки только `entityType` и `id`.
4. Проверьте переименование и подтверждение удаления через «Настроить фильтр». Работайте только со своей тестовой записью.

Страница хранит пресеты в localStorage отдельно от последней выборки и раскладки. Перенесите булавку на другой пресет и откройте страницу заново. Должен примениться новый выбор. Поиск поверх пресета хранится только в последней выборке. См. [правила восстановления](./filter-integration.md).

## Отдельный пример с localStorage

В [тестовой схеме](../test/fixtures/filter.ts) «Сумма» имеет тип `decimal`. Редактор возвращает строку `'100'`. Разрешены только сумма `>= 100` и тестовый флаг со значением `true`. Сначала сохраните только сумму с именем «QA». Выберите «QA», включите флаг, скройте его через «Добавить поле» и отмените изменения панели без сохранения. Перезагрузите страницу и снова выберите «QA». Проверьте, что сохранена только сумма, флаг по-прежнему виден и не заполнен. Для копии используйте «Копия QA».

Для нескольких фильтров в одном контексте передавайте отдельный `filterId` в `createPresetStore` и тот же идентификатор вторым аргументом в `presetKey(personal, filterId)`. При отсутствии параметра сохраняется прежний ключ. Не включайте новый параметр для существующих данных без явного переноса. Хранилище читает синхронно, а запись может возвращать Promise. Методы изменения списка ждут подтверждения и передают ошибку вызывающему коду.

Хост создаёт экземпляр на каждый scope. При смене пользователя, контекста или схемы пересоздайте хост с новым key. Никакого чтения localStorage на сервере. Используйте непрозрачные идентификаторы и только согласованные названия фильтров и безопасные значения, без ФИО, токенов, произвольного текста и данных контактов.

```ts
import { ref, onMounted } from 'vue'
import B24Button from '../src/runtime/components/Button.vue'
import FieldCatalogDialog from '../src/runtime/components/FieldCatalogDialog.vue'
import FilterField from '../src/runtime/components/FilterField.vue'
import PresetList from '../src/runtime/components/PresetList.vue'
import FilterPanel from '../src/runtime/components/FilterPanel.vue'
import { createPresetStore, presetKey } from '../src/runtime/utils/presetStore'
import { scope, schema } from '../test/fixtures/filter'
import type { FilterPreset, FilterSnapshot } from '../src/runtime/types/filter'

const personal = { ...scope, kind: 'personal' as const }
const scopeKey = JSON.stringify([presetKey(personal), scope.revision])
const store = createPresetStore({
  scope, schema, titles: ['QA', 'Копия QA'],
  allow: c => (c.field === 'crm.deal.opportunity' && c.operator === '>=' && c.value === '100')
    || (c.field === 'crm.deal.UF_CRM_QA_FLAG' && c.operator === '=' && c.value === true)
})
const defaults: FilterSnapshot = {
  applied: { logic: 'and', conditions: [] },
  visibleFields: ['crm.deal.opportunity', 'crm.deal.UF_CRM_QA_FLAG'],
  summary: { tokens: [] }
}
const catalog = schema.fields.filter(field => defaults.visibleFields.includes(field.key))
const applied = ref(defaults)
const pageIndex = ref(0)
const items = ref<FilterPreset[]>([])
const captured = ref<FilterPreset>()
const committed = ref<FilterPreset>()
const busy = ref(false)
const error = ref('')
const mine = () => items.value.filter(p => p.scope.kind === 'personal')
function choose(p: FilterPreset, select: (p: FilterPreset) => void) {
  captured.value = JSON.parse(JSON.stringify(p))
  select(p)
}
function cancel() {
  captured.value = committed.value
  error.value = ''
}
function apply(snapshot: FilterSnapshot, index: number) {
  committed.value = captured.value?.id === snapshot.presetId ? captured.value : undefined
  captured.value = committed.value
  applied.value = snapshot
  pageIndex.value = index
}
async function run(task?: () => Promise<FilterPreset | FilterPreset[] | void>) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const previous = mine()
    const result = await task?.()
    // Never advance the captured revision from a reload or a stale list.
    const written = Array.isArray(result) ? result : result ? [result] : []
    for (const slot of [captured, committed]) {
      const saved = slot.value
      if (!saved || !previous.some(p => p.id === saved.id && p.revision === saved.revision)) continue
      const updated = written.find(p => p.id === saved.id)
      if (updated) slot.value = updated
    }
    items.value = await store.list(personal, new AbortController().signal)
  } catch (cause) {
    error.value = cause instanceof Error && cause.message === 'web-locks-required'
      ? 'Для записи в localStorage требуется браузер с поддержкой Web Locks в безопасном контексте.'
      : 'Проверьте версию, название и доступность полей'
  } finally {
    busy.value = false
  }
}
onMounted(() => run())
```

Хост запоминает версию при выборе. Перезагрузка списка не даёт права перезаписать более новую версию. При конфликте сохраните копию или заново выберите запись. Во время записи Apply заблокирован. Для загрузки таблицы используйте `applied.value.applied` и `pageIndex.value` в запросе хоста.

```vue
<FilterPanel
  :key="scopeKey" :model-value="applied" :defaults="defaults" :fields="schema.fields"
  search-field="crm.deal.title" search-operator="=" :persisted-preset="captured"
  :loading="busy" :error="error" @apply="apply" @cancel="cancel"
>
  <template #presets="{ draft, select, persistedPreset }">
    <PresetList
      :scope="personal" :items="items" :draft="draft"
      :persisted-preset="persistedPreset" :loading="busy" :error="error"
      @select="p => choose(p, select)" @reload="run()"
      @save="(p, rev) => run(() => store.save(p, rev))"
      @remove="p => run(() => store.remove(p.scope, p.id, p.revision))"
      @move="(p, index) => run(() => store.layout(mine(), { id: p.id, index }))"
      @restore="run(() => store.layout(mine()))"
    />
  </template>
  <template #field="{ field, condition, update, invalid }">
    <FilterField :field="field" :model-value="condition" @update:model-value="update" @invalid="invalid" />
  </template>
  <template #catalog="{ visibleFields, setFields }">
    <FieldCatalogDialog
      mode="filter" :fields="catalog" :model-value="visibleFields"
      :defaults="defaults.visibleFields" @update:model-value="setFields"
    >
      <B24Button label="Добавить поле" size="sm" color="air-tertiary" />
    </FieldCatalogDialog>
  </template>
</FilterPanel>
```

Хост может добавить в catalog системные и общие фильтры с уникальными ID и получить их через list с нужным kind. Локальные изменения разрешены только для personal. Меняйте порядок перетаскиванием или клавишами Alt+↑/↓. Для редактируемого начального списка передайте initialPersonal. Сохранённый пустой список останется пустым. Флаги pinned и isDefault синхронизированы. При чтении старых записей приоритет имеет первый isDefault, затем первая булавка.

Проверка версии охватывает весь список при перестановке и каждую запись при сохранении. Для записи в `window.localStorage` нужен Web Locks API в безопасном контексте. Все вкладки должны использовать одну блокировку по ключу области. Если `navigator.locks.request` недоступен, список можно читать, но сохранение, удаление, перестановка, восстановление порядка и подтверждение миграции завершаются ошибкой `web-locks-required`. Это относится и к явно переданному `window.localStorage`. Для изолированного хранилища в памяти без Web Locks сохраняется синхронная запись. Если хост передаёт собственную обёртку над общим хранилищем, он отвечает за координацию записи.

При конфликте перечитайте список, сравните версии и явно выберите новую копию или повторное редактирование. При неизвестном поле или другой версии схемы запись блокируется. Хост должен согласовать сопоставление полей и миграцию. Автоматического удаления условий и принудительной перезаписи нет.

Для смены схемы вызовите `const plan = store.prepareMigration()` в хосте. Покажите `plan.from`, `plan.to` и `plan.fields`. Получите явное согласие на сопоставление каждого ключа, включая неизменённые. Только после подтверждения передайте `await plan.confirm(mapping)`, где `mapping` имеет тип `ReadonlyMap<FieldKey, FieldKey>`. Затем заново откройте панель с новым scope. При отмене просто отбросьте план. Неизвестный оператор, неполная карта, отсутствие прав или изменение исходной записи блокируют всю операцию. Интерфейс сопоставления принадлежит хосту.

Локальные флаги могут ограничить личный фильтр. Изменение записи не расширяет её права. localStorage доступен коду того же origin, поэтому реальные права всегда проверяет сервер. Используйте HTTPS либо localhost для создания UUID.

## Граница REST

Для личных настроек предлагается отдельный адаптер хоста через SDK actions.v2.call.make в контексте текущего пользователя с user.option.get/set. Для общих нужен отдельный административный адаптер с проверкой прав на сервере и app.option.get/set. Пользовательский кэш всегда изолирован. Не считать клиентские permissions доказательством прав или пару get/set атомарной проверкой версии. В локальном режиме REST не вызывается.

На выделенном QA-пресете остаётся проверить полный цикл создания, повторного чтения, копии, изменения, переименования, закрепления, выбора по умолчанию, перестановки, отмены после скрытия связи, восстановления и подтверждённого удаления. Отдельно проверить запрет чужой записи, устаревшую версию во второй вкладке и смену схемы. Общие настройки не менять.
