# Сохранённые фильтры · локальный QA

На панели без слота presets нельзя сохранить или повторно выбрать условия. Для проверки подключите PresetList к FilterPanel и оставьте загрузку B24Table у хоста. Воспроизведение регрессии отмены — выберите фильтр, добавьте условие связи, скройте поле, отмените, перезагрузите страницу и откройте фильтр повторно. Идентификатор связи должен отсутствовать и в черновике, и в хранилище.

## Пример на фикстурах

Импорты прямые до общей регистрации. Хост создаёт экземпляр на каждый scope. При смене пользователя, контекста или схемы пересоздайте хост с новым key. Никакого чтения localStorage на сервере. Используйте непрозрачные идентификаторы и только согласованные названия фильтров и безопасные значения, без ФИО, токенов, произвольного текста и данных контактов.

```ts
import { ref, onMounted } from 'vue'
import PresetList from '../src/runtime/components/PresetList.vue'
import FilterPanel from '../src/runtime/components/FilterPanel.vue'
import { createPresetStore, presetKey } from '../src/runtime/utils/presetStore'
import { scope, schema } from '../test/fixtures/filter'
import type { FilterPreset, FilterSnapshot } from '../src/runtime/types/filter'

const personal = { ...scope, kind: 'personal' as const }
const scopeKey = JSON.stringify([presetKey(personal), scope.revision])
const store = createPresetStore({
  scope, schema, titles: ['QA', 'Копия QA'],
  allow: c => c.field === 'crm.deal.opportunity' && c.value === '100'
})
const defaults: FilterSnapshot = { applied: { logic: 'and', conditions: [] }, visibleFields: [], summary: { tokens: [] } }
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
  } catch {
    error.value = 'Проверьте версию, название и доступность полей'
  } finally {
    busy.value = false
  }
}
onMounted(() => run())
```

Хост запоминает версию при выборе. Перезагрузка списка не даёт права перезаписать более новую версию. При конфликте сохраните копию или заново выберите запись. Во время записи Apply заблокирован. Для таблицы передайте applied и pageIndex загрузчику из примера filter-panel.md.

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
</FilterPanel>
```

Хост может добавить в catalog системные и общие фильтры с уникальными ID и получить их через list с нужным kind. Локальные изменения разрешены только для personal. Перетаскивание, Alt+↑/↓ и меню меняют порядок личного списка. Закрепление хранится отдельным признаком. По умолчанию выбирается максимум один личный фильтр. Хост решает, применять ли его при открытии. Предложение для обсуждения — восстановление сортирует по названию и снимает обе отметки, сохраняя условия. Подтверждение удаления необратимо. Явный Save не вызывает Apply. Отмена панели не отменяет уже подтверждённую запись.

Проверка версии охватывает весь список при перестановке и каждую запись при сохранении. При наличии Web Locks вкладки сериализуют запись. Без них между вкладками нет гарантии атомарности. При конфликте перечитайте список, сравните версии и явно выберите новую копию или повторное редактирование. При неизвестном поле или другой версии схемы запись блокируется. Хост должен согласовать сопоставление полей и миграцию. Автоматического удаления условий и принудительной перезаписи нет.

Для смены схемы вызовите `const plan = store.prepareMigration()` в хосте. Покажите `plan.from`, `plan.to` и `plan.fields`. Получите явное согласие на сопоставление каждого ключа, включая неизменённые. Только после подтверждения передайте `await plan.confirm(mapping)`, где `mapping` имеет тип `ReadonlyMap<FieldKey, FieldKey>`. Затем заново откройте панель с новым scope. При отмене просто отбросьте план. Неизвестный оператор, неполная карта, отсутствие прав или изменение исходной записи блокируют всю операцию. Интерфейс сопоставления принадлежит хосту.

Локальные флаги могут ограничить личный фильтр. Изменение записи не расширяет её права. localStorage доступен коду того же origin, поэтому реальные права всегда проверяет сервер. Используйте HTTPS либо localhost для создания UUID.

## Граница REST

Для личных настроек предлагается отдельный адаптер хоста через SDK actions.v2.call.make в контексте текущего пользователя с user.option.get/set. Для общих нужен отдельный административный адаптер с проверкой прав на сервере и app.option.get/set. Пользовательский кэш всегда изолирован. Не считать клиентские permissions доказательством прав или пару get/set атомарной проверкой версии. В локальном режиме REST не вызывается.

На выделенном QA-пресете остаётся проверить полный цикл создания, повторного чтения, копии, изменения, переименования, закрепления, выбора по умолчанию, перестановки, отмены после скрытия связи, восстановления и подтверждённого удаления. Отдельно проверить запрет чужой записи, устаревшую версию во второй вкладке и смену схемы. Общие настройки не менять.
