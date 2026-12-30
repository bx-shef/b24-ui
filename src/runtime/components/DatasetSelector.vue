<script setup lang="ts">
import type { Dataset, DatasetProvider, FieldKey, FilterContext, FilterSchema, Query } from '../types/filter'
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useComponentProps } from '../composables/useComponentProps'
import { assertDatasetContext, planDatasetChange } from '../utils/dataset'
import B24Select from './Select.vue'
import B24Alert from './Alert.vue'
import B24Button from './Button.vue'

const _props = defineProps<{
  context: FilterContext
  provider: DatasetProvider
  current: FilterSchema
  query: Query
  mapping?: Partial<Record<FieldKey, FieldKey>>
  disabled?: boolean
  validate: (query: Query, schema: FilterSchema, signal: AbortSignal) => Promise<boolean>
}>()
const props = useComponentProps('datasetSelector', _props)
const emit = defineEmits<{
  invalidate: []
  apply: [query: Query, schema: FilterSchema]
  cancel: []
}>()
const datasets = shallowRef<Dataset[]>([])
const items = computed(() => datasets.value.map(d => ({ value: d.id, label: d.title, disabled: d.disabled })))
const selected = ref('')
const loading = ref(false)
const error = ref(false)
const pending = shallowRef<(ReturnType<typeof planDatasetChange> & { schema: FilterSchema })>()
let active: AbortController | undefined

function clear() {
  active?.abort()
  pending.value = undefined
  selected.value = ''
  error.value = false
  loading.value = false
}
async function run(task: (signal: AbortSignal) => Promise<void>) {
  active?.abort()
  const controller = new AbortController()
  active = controller
  loading.value = true
  error.value = false
  try {
    assertDatasetContext(props.context)
    await task(controller.signal)
  } catch {
    if (!controller.signal.aborted) error.value = true
  } finally {
    if (!controller.signal.aborted) loading.value = false
  }
}
function discover() {
  clear()
  datasets.value = []
  if (props.disabled) return
  return run(async (signal) => {
    const list = await props.provider.listDatasets(props.context, signal)
    if (signal.aborted) return
    if (new Set(list.map(d => d.id)).size !== list.length || list.some(d => !d.id.trim() || !d.revision.trim())) throw new Error('Invalid datasets')
    datasets.value = list
  })
}
function select(id: string) {
  const dataset = datasets.value.find(d => d.id === id && !d.disabled)
  if (!dataset || props.disabled) return
  clear()
  selected.value = id
  emit('invalidate')
  return run(async (signal) => {
    const schema = await props.provider.getSchema(id, signal)
    if (signal.aborted) return
    pending.value = { ...planDatasetChange(props.context, props.query, props.current, dataset, schema, props.mapping), schema }
  })
}
function apply() {
  const plan = pending.value
  if (!plan || loading.value || props.disabled) return
  return run(async (signal) => {
    const valid = await props.validate(plan.next, plan.schema, signal)
    if (signal.aborted) return
    if (!valid) throw new Error('Invalid dataset')
    clear()
    emit('apply', plan.next, plan.schema)
  })
}
function cancel() {
  clear()
  emit('cancel')
}
watch([() => props.context, () => props.provider, () => props.disabled], discover, { deep: true, immediate: true, flush: 'sync' })
watch([() => props.query, () => props.current, () => props.mapping], () => {
  if (selected.value) cancel()
}, { deep: true, flush: 'sync' })
onBeforeUnmount(clear)
</script>

<template>
  <div data-slot="root" class="flex min-w-0 flex-col gap-3 wrap-anywhere" :aria-busy="loading">
    <B24Select
      class="w-full min-w-0"
      :items="items"
      :model-value="selected || items.find(item => item.value === props.current.datasetId)?.value"
      :disabled="props.disabled || !items.length"
      aria-label="Источник данных"
      placeholder="Выберите источник"
      @update:model-value="select"
    />
    <p v-if="loading" role="status" data-slot="loading">Загрузка…</p>
    <B24Alert v-else-if="error" role="alert" data-slot="error" color="air-secondary-alert" title="Не удалось проверить источник или нет доступа.">
      <template #actions>
        <B24Button label="Повторить" size="sm" @click="selected ? select(selected) : discover()" />
      </template>
    </B24Alert>
    <p v-else-if="!items.length && !props.disabled" role="status" data-slot="empty">Нет доступных источников</p>
    <div v-if="pending" data-slot="preview" class="space-y-2">
      <p data-slot="summary">Полей в источнике — {{ pending.schema.fields.length }}</p>
      <B24Alert
        v-if="pending.issues.length"
        role="alert"
        data-slot="conflict"
        color="air-secondary"
        title="При переходе будут исключены несовместимые условия, столбцы или сортировка"
      >
        <template #description>
          <ul data-slot="issues" class="list-inside list-disc wrap-anywhere">
            <li v-for="issue in pending.issues" :key="issue" data-slot="issue">{{ issue }}</li>
          </ul>
        </template>
      </B24Alert>
      <slot :query="pending.next" :schema="pending.schema" />
    </div>
    <div v-if="selected" data-slot="actions" class="flex flex-wrap gap-2">
      <B24Button v-if="pending" color="air-primary" :label="pending.issues.length ? 'Исключить и перейти' : 'Применить'" :disabled="loading || props.disabled" @click="apply" />
      <B24Button label="Отмена" color="air-secondary-no-accent" @click="cancel" />
    </div>
  </div>
</template>
