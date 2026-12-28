<script setup lang="ts">
import type { FieldKey, FieldSchema } from '../types/filter'
import { computed, ref, watch } from 'vue'
import { useComponentProps } from '../composables/useComponentProps'
import icons from '../dictionary/components'
import B24Modal from './Modal.vue'
import B24Checkbox from './Checkbox.vue'
import B24Button from './Button.vue'
import B24Input from './Input.vue'

const _props = withDefaults(defineProps<{
  fields: readonly FieldSchema[]
  mode: 'filter' | 'columns'
  modelValue: readonly FieldKey[]
  defaults?: readonly FieldKey[]
  searchable?: boolean
  flat?: boolean
  loading?: boolean
  disabled?: boolean
  error?: string
}>(), { searchable: true })
const props = useComponentProps('fieldCatalogDialog', _props)
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ 'update:modelValue': [keys: FieldKey[]] }>()
const catalogRoot = ref<HTMLElement>()
function focusGroup(index: number) {
  const section = catalogRoot.value?.querySelectorAll<HTMLElement>('[data-slot="section"]')[index]
  section?.focus({ preventScroll: true })
  section?.scrollIntoView?.({ block: 'start' })
}

const search = ref('')
const draft = ref(new Set<FieldKey>())
const catalog = computed(() => {
  const flag = props.mode === 'filter' ? 'filterable' : 'displayable'
  return props.fields.filter(f => f.permissions[flag] && f.capabilities[flag])
})
const compactColumns = computed(() => props.mode === 'columns' && !props.flat && catalog.value.length > 0
  && catalog.value.every(f => f.group === catalog.value[0]?.group))
const blocked = computed(() => props.disabled || props.loading || !!props.error || !catalog.value.length)
const locked = (field: FieldSchema) => !!(field.required || field.disabled)

function reset(defaults = false) {
  const saved = new Set(props.modelValue)
  const initial = props.defaults && new Set(props.defaults)
  const next = new Set<FieldKey>()
  for (const f of catalog.value) {
    const preferred = initial?.has(f.key) ?? (props.mode === 'filter' ? f.defaultFilter : f.defaultColumn)
    if (f.required || (defaults && !f.disabled ? preferred : saved.has(f.key))) next.add(f.key)
  }
  const order = defaults ? props.defaults ?? [] : props.modelValue
  draft.value = new Set([...order.filter(key => next.has(key)), ...next])
}

// A change of selection context discards the previous draft, including search.
watch([open, () => props.mode, () => props.fields, () => props.modelValue], () => {
  search.value = ''
  reset()
}, { immediate: true, deep: true })

const results = computed(() => {
  const term = props.searchable ? search.value.trim().toLowerCase() : ''
  return catalog.value.filter(f => [f.title, f.name, f.key].some(v => v.toLowerCase().includes(term)))
})
const groups = computed(() => {
  const sections = new Map<string, FieldSchema[]>()
  for (const f of results.value) {
    const title = props.flat ? '' : f.group || 'Поля'
    if (!sections.has(title)) sections.set(title, [])
    sections.get(title)!.push(f)
  }
  return sections
})
const editable = (fields: FieldSchema[]) => fields.filter(f => !locked(f))
function state(fields: FieldSchema[]) {
  const items = editable(fields)
  const count = items.filter(f => draft.value.has(f.key)).length
  return count === 0 ? false : count === items.length ? true : 'indeterminate'
}
function set(fields: FieldSchema[], checked: boolean) {
  if (blocked.value) return
  for (const field of editable(fields)) {
    if (checked) draft.value.add(field.key)
    else draft.value.delete(field.key)
  }
}
function apply() {
  if (blocked.value) return
  emit('update:modelValue', [...draft.value])
  open.value = false
}
</script>

<template>
  <B24Modal
    v-model:open="open"
    :title="props.mode === 'filter' ? 'Настройка полей фильтра' : 'Столбцы таблицы'"
    :b24ui="{ content: compactColumns ? 'max-w-[34rem]' : 'max-w-[50rem]', body: 'min-h-0', footer: 'shrink-0 gap-2 py-3 sm:py-3 border-t border-(--ui-color-divider-default) max-md:flex-row! max-md:items-center!' }"
  >
    <template v-if="$slots.default" #default>
      <slot />
    </template>
    <template #body>
      <div ref="catalogRoot" data-slot="catalog" class="space-y-4 pb-3 wrap-anywhere" :aria-busy="props.loading">
        <div class="flex flex-wrap items-center gap-2">
          <B24Input
            v-if="props.searchable"
            v-model="search"
            class="w-full min-w-0 sm:w-52"
            :b24ui="{ base: 'h-10' }"
            :trailing-icon="icons.search"
            aria-label="Поиск по полям"
            placeholder="Поиск по полям"
            :disabled="props.disabled || props.loading"
            @focusin="catalogRoot?.scrollIntoView?.({ block: 'start' })"
          />
          <nav v-if="groups.size > 1 && !blocked" aria-label="Группы полей" class="flex min-w-0 max-w-full flex-wrap gap-2 sm:ms-auto">
            <B24Button
              v-for="(title, index) in Array.from(groups.keys())"
              :key="title"
              class="max-w-full min-w-0"
              size="sm"
              color="air-secondary-accent"
              :label="title"
              :aria-label="`Перейти к группе ${title}`"
              @click="focusGroup(index)"
            />
          </nav>
          <span v-if="!props.loading && !props.error" data-slot="count" role="status" class="text-description sm:ms-auto">Выбрано {{ draft.size }} из {{ catalog.length }}</span>
        </div>
        <p v-if="props.error" role="alert" data-slot="error">{{ props.error }}</p>
        <p v-else-if="props.loading" role="status" data-slot="loading">Загрузка полей…</p>
        <template v-else>
          <p v-if="!results.length" role="status" data-slot="empty">{{ catalog.length ? 'Ничего не найдено' : 'Нет доступных полей' }}</p>
          <section
            v-for="[title, items] in groups"
            :key="title"
            data-slot="section"
            tabindex="-1"
            class="scroll-mt-1 rounded-md focus-visible:outline-2 focus-visible:outline-(--ui-color-accent-main-primary)"
            :aria-label="title || 'Поля'"
          >
            <B24Checkbox
              v-if="title"
              class="mb-1 min-h-10 items-center border-b border-(--ui-color-divider-default)"
              :b24ui="{ label: 'font-semibold' }"
              :label="title"
              :aria-label="title"
              :model-value="state(items)"
              :disabled="blocked || !editable(items).length"
              @update:model-value="set(items, $event === true)"
            />
            <div data-slot="fields" class="grid grid-cols-1 gap-1 sm:grid-cols-2" :class="{ 'md:grid-cols-4': !compactColumns }">
              <B24Checkbox
                v-for="f in items"
                :key="f.key"
                class="min-w-0 rounded-md px-2 py-1.5"
                :class="{ 'bg-(--ui-color-design-selection-bg)': draft.has(f.key) }"
                :label="f.title"
                :title="f.title"
                :aria-label="[f.group, f.title].filter(Boolean).join(', ')"
                :description="f.reason || (f.required ? 'Обязательное поле' : undefined)"
                :b24ui="{ wrapper: 'min-w-0 wrap-anywhere', label: 'md:truncate' }"
                :model-value="draft.has(f.key)"
                :disabled="blocked || locked(f)"
                @update:model-value="set([f], $event === true)"
              >
                <template #label>
                  <span :title="f.title">{{ f.title }}</span>
                </template>
              </B24Checkbox>
            </div>
          </section>
        </template>
      </div>
    </template>
    <template #footer>
      <div
        class="flex w-full min-w-0 flex-wrap items-center justify-end gap-2 max-sm:gap-1"
        :class="{ 'md:grid md:grid-cols-[1fr_auto_1fr]': !compactColumns }"
      >
        <div v-if="!props.error && !props.loading && catalog.length" data-slot="controls" class="me-auto flex max-h-[24dvh] min-w-0 flex-wrap items-center gap-1 overflow-y-auto p-1">
          <B24Checkbox
            :aria-label="props.searchable && search.trim() ? 'Все найденные' : 'Весь каталог'"
            :label="props.searchable && search.trim() ? 'Все найденные' : 'Весь каталог'"
            :model-value="state(results)"
            :disabled="blocked || !editable(results).length"
            @update:model-value="set(results, $event === true)"
          />
          <B24Button
            v-if="props.searchable && search.trim()"
            size="sm"
            color="air-secondary-no-accent"
            label="Выбрать весь каталог"
            :disabled="blocked"
            @click="set(catalog, true)"
          />
          <B24Button size="sm" color="air-tertiary-no-accent" label="Очистить всё" :disabled="blocked" @click="set(catalog, false)" />
        </div>
        <div class="order-last flex flex-wrap justify-end gap-2 md:order-none md:col-start-2">
          <B24Button color="air-primary" label="Применить" :disabled="blocked" @click="apply" />
          <B24Button label="Отмена" color="air-secondary-no-accent" @click="open = false" />
        </div>
        <B24Button
          v-if="!props.error && !props.loading && catalog.length"
          :disabled="blocked"
          class="justify-self-end"
          size="sm"
          color="air-tertiary-no-accent"
          label="По умолчанию"
          @click="reset(true)"
        />
      </div>
    </template>
  </B24Modal>
</template>
