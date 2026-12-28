<script setup lang="ts">
import type { FieldKey, FilterSnapshot, Query } from '../../../../src/runtime/types/filter'
import { createFilterLoader } from '../../../../src/runtime/utils/filter-page'
import { dealScope, demoSource } from '../qa590/demo'

const columns = [
  { accessorKey: 'id', header: 'ID' },
  { accessorKey: 'title', header: 'Сделка' },
  { accessorKey: 'opportunity', header: 'Сумма' }
]
const draft = ref('')
const saved = ref('')
const applied = shallowRef<FilterSnapshot>({ applied: { logic: 'and', conditions: [] }, summary: { tokens: [] }, visibleFields: ['crm.deal.opportunity'] })
const sorting = shallowRef<{ id: string, desc: boolean }[]>([])
const pagination = shallowRef({ pageIndex: 0, pageSize: 10 })
const mode = ref('normal')
const loader = computed(() => createFilterLoader(demoSource(mode.value)))
const data = shallowRef<Record<string, unknown>[]>([])
const count = ref<string | null>(null)
const error = ref('')
const loading = ref(true)
const end = ref(false)
const retry = ref(0)
const invalid = computed(() => draft.value.trim() !== '' && (!/^-?\d+(?:[.,]\d+)?$/.test(draft.value.trim()) || !Number.isFinite(Number(draft.value.replace(',', '.')))))

function resetPage() {
  pagination.value = { ...pagination.value, pageIndex: 0 }
  end.value = false
}
function apply(snapshot: FilterSnapshot) {
  applied.value = snapshot
  resetPage()
}
function submit() {
  if (invalid.value) return
  saved.value = draft.value.trim()
  const value = Number(saved.value.replace(',', '.'))
  apply({
    ...applied.value,
    applied: { logic: 'and', conditions: saved.value ? [{ field: 'crm.deal.opportunity', operator: '>=', value }] : [] },
    summary: { tokens: saved.value ? [{ id: 'min', kind: 'condition', label: 'От ' + saved.value }] : [] }
  })
}
function sort() {
  sorting.value = [{ id: 'opportunity', desc: !sorting.value[0]?.desc }]
}
watch([sorting, mode], resetPage, { flush: 'sync' })
onMounted(() => {
  watch([applied, sorting, pagination, loader, retry], async (_, __, cleanup) => {
    const current = loader.value
    cleanup(current.cancel)
    loading.value = true
    error.value = ''
    data.value = []
    count.value = null
    const query: Query = {
      scope: dealScope, applied: toRaw(applied.value.applied), select: ['crm.deal.title', 'crm.deal.opportunity'],
      sorting: sorting.value.map(item => ({ id: `crm.deal.${item.id}` as FieldKey, desc: item.desc })), ...pagination.value
    }
    const result = await current.load(query)
    if (result.status === 'cancelled') return
    if (result.status === 'success') {
      if (!result.data.items.length && query.pageIndex > 0) {
        end.value = true
        move(-1, true)
        return
      }
      data.value = result.data.items
      count.value = result.data.count
    } else if (result.status === 'error') {
      error.value = result.error.code === 'forbidden' ? 'Нет доступа к сделкам' : 'Не удалось загрузить сделки'
    }
    loading.value = false
  }, { immediate: true })
})
const hasNext = computed(() => count.value === null
  ? !end.value && data.value.length === pagination.value.pageSize
  : BigInt(count.value) > BigInt(pagination.value.pageIndex + 1) * BigInt(pagination.value.pageSize))
function move(delta: number, last = false) {
  end.value = last
  pagination.value = { ...pagination.value, pageIndex: pagination.value.pageIndex + delta }
}
</script>

<template>
  <section class="w-full max-w-4xl min-w-0 space-y-4 max-sm:px-3" aria-label="Сделки">
    <div class="flex items-center justify-between gap-2 flex-wrap">
      <h1 class="text-xl font-semibold">
        Сделки · Воронка 0
      </h1>
      <B24Badge label="QA · Синтетические данные" />
    </div>
    <div class="flex flex-wrap gap-2">
      <B24Button
        v-for="item in [{ id: 'normal', label: 'Со счётчиком' }, { id: 'unknown', label: 'Без счётчика' }, { id: 'denied', label: 'Отказ 403' }]"
        :key="item.id"
        :label="item.label"
        :aria-pressed="mode === item.id"
        :color="mode === item.id ? 'air-primary' : 'air-secondary'"
        @click="mode = item.id"
      />
    </div>
    <form class="flex items-end flex-wrap gap-2" @submit.prevent="submit" @keydown.esc="draft = saved">
      <B24FormField label="Минимальная сумма" :error="invalid ? 'Введите число' : undefined">
        <B24Input v-model="draft" placeholder="Например, 100" />
      </B24FormField>
      <B24Button type="submit" color="air-primary" label="Применить" :disabled="invalid" />
      <B24Button type="button" label="Отмена" :disabled="draft === saved" @click="draft = saved" />
      <B24Button type="button" label="Сбросить" @click="draft = ''; submit()" />
    </form>
    <div class="flex items-center justify-between gap-2 flex-wrap">
      <span>{{ applied.summary.tokens[0]?.label ?? 'Все суммы' }}</span>
      <B24Button :label="sorting[0]?.desc ? 'Сумма ↓' : sorting.length ? 'Сумма ↑' : 'По сумме'" @click="sort" />
    </div>
    <div v-if="error" role="alert" class="flex items-center gap-2 flex-wrap">
      <span>{{ error }}</span>
      <B24Button label="Повторить" @click="retry++" />
    </div>
    <template v-else>
      <B24Table
        v-model:sorting="sorting"
        v-model:pagination="pagination"
        :data="data"
        :columns="columns"
        :loading="loading"
        :get-row-id="row => 'crm.deal:' + row.id"
        :column-filters-options="{ manualFiltering: true }"
        :sorting-options="{ manualSorting: true }"
        :pagination-options="{ manualPagination: true, pageCount: -1 }"
        empty="Сделок не найдено"
        class="w-full overflow-x-auto"
      >
        <template #loading>
          Загрузка…
        </template>
      </B24Table>
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <B24Button label="Назад" :disabled="loading || pagination.pageIndex === 0" @click="move(-1)" />
        <span aria-live="polite" class="wrap-anywhere">Страница {{ pagination.pageIndex + 1 }} · Всего {{ count ?? '—' }}</span>
        <B24Button label="Далее" :disabled="loading || !hasNext" @click="move(1)" />
      </div>
    </template>
  </section>
</template>
