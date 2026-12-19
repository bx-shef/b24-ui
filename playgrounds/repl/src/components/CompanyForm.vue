<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'

type Field = { id: string, label: string, required: boolean, extra: boolean }
type Layout = { fields: Field[], list: boolean, filter: boolean, wide: boolean, promo: boolean }
const props = defineProps<{ layout: Layout, preview?: Layout }>()
const displayed = computed(() => props.preview ?? props.layout)
function motionAllowed() {
  return typeof matchMedia !== 'undefined' && !matchMedia('(prefers-reduced-motion: reduce)').matches
}

const rows = ref([
  { id: 'c0', name: 'Ромашка', city: 'Минск' },
  { id: 'c1', name: 'Лён', city: 'Брест' },
  { id: 'c2', name: 'Василёк', city: 'Гомель' }
])
const query = ref('')
const results = computed(() => rows.value.filter(row => !props.layout.filter || row.name.toLowerCase().includes(query.value.toLowerCase())))
const drafts = reactive<Record<string, Record<string, string>>>({ new: {} })
const active = ref('new')
const values = computed(() => drafts[active.value]!)
const expanded = ref(false)
const attempted = ref(false)
const saved = ref(false)
const promo = ref(false)
const form = ref<HTMLFormElement>()
const extra = computed(() => displayed.value.fields.filter(f => f.extra))
const filled = computed(() => extra.value.filter(f => values.value[f.id]?.trim()).length)
const visible = computed(() => [
  ...displayed.value.fields.filter(f => !f.extra),
  ...(expanded.value ? extra.value : [])
])
const errors = computed(() => {
  const messages: Record<string, string> = {}
  for (const f of displayed.value.fields) {
    const value = values.value[f.id]?.trim()
    if (f.required && !value) messages[f.id] = 'Заполните поле'
    if (f.id === 'email' && value && !/^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/.test(value)) messages[f.id] = 'Проверьте адрес почты'
  }
  return messages
})
function select(id: string) {
  drafts[id] ??= { name: rows.value.find(row => row.id === id)?.name ?? '' }
  active.value = id
  attempted.value = saved.value = false
  form.value?.querySelector('input')?.focus()
}
async function save() {
  if (props.preview) return
  attempted.value = true
  saved.value = !Object.keys(errors.value).length
  if (!saved.value) {
    if (extra.value.some(f => errors.value[f.id])) expanded.value = true
    await nextTick()
    form.value?.querySelector<HTMLElement>('[data-error] input')?.focus()
    return
  }
  promo.value = props.layout.promo
}
watch(() => props.layout, (layout, old) => {
  saved.value = false
  if (layout.fields.some(f => f.extra && !old.fields.find(v => v.id === f.id)?.extra)) expanded.value = false
  if (!layout.promo) promo.value = false
})
let displaced: { id: string, fallback: HTMLElement } | undefined
watch(displayed, async (layout, old) => {
  const target = form.value?.querySelector<HTMLElement>('input:focus')
  const restore = displaced && displaced.fallback === document.activeElement ? displaced.id : undefined
  const id = target?.closest<HTMLElement>('[data-field]')?.dataset.field ?? restore
  displaced = undefined
  await nextTick()
  for (const el of form.value?.querySelectorAll<HTMLElement>('[data-field]') ?? []) {
    const prev = old.fields.find(f => f.id === el.dataset.field)
    const next = layout.fields.find(f => f.id === el.dataset.field)
    if (prev && prev.required !== next?.required && motionAllowed()) {
      el.animate([{ backgroundColor: 'color-mix(in srgb, var(--ui-color-accent-main-primary) 15%, transparent)' }, { backgroundColor: 'transparent' }], 600)
    }
  }
  if (id) {
    const replacement = form.value?.querySelector<HTMLElement>('[data-field="' + id + '"]:not(.crm-leave-active) input')
    const fallback = form.value?.querySelector<HTMLElement>('[data-extra]') ?? form.value?.querySelector('input')
    if (!replacement && fallback && props.preview) displaced = { id, fallback }
    ;(replacement ?? fallback)?.focus({ preventScroll: true })
  }
})
</script>

<template>
  <div class="mx-auto flex w-full flex-wrap items-start justify-center gap-4">
    <B24Card v-if="props.layout.list" class="min-w-0 flex-1 basis-64">
      <h2 class="mb-3 font-semibold">Компании</h2>
      <B24Input v-if="props.layout.filter" v-model="query" aria-label="Поиск компаний" placeholder="Найти компанию" class="mb-2 w-full" />
      <B24Table v-if="results.length" :data="results" :columns="[{ accessorKey: 'name', header: 'Компания' }, { accessorKey: 'city', header: 'Город' }]">
        <template #name-cell="{ row }">
          <B24Button size="sm" color="air-secondary-no-accent" :label="row.original.name" @click="select(row.original.id)" />
        </template>
      </B24Table>
      <p v-else role="status">Нет совпадений</p>
      <B24Button label="Новая компания" class="mt-3" @click="select('new')" />
    </B24Card>
    <B24Card class="w-full min-w-0 flex-1 basis-80" :class="props.layout.wide ? 'max-w-3xl' : 'max-w-md'">
      <h2 class="mb-5 text-xl font-semibold">{{ active === 'new' ? 'Новая компания' : rows.find(row => row.id === active)?.name }}</h2>
      <form ref="form" novalidate @input="saved = false" @submit.prevent="save">
        <template v-for="group in [false, true]" :key="String(group)">
          <B24Button
            v-if="group && extra.length"
            data-extra
            class="my-4"
            type="button"
            color="air-secondary-no-accent"
            :aria-expanded="expanded"
            :label="(expanded ? 'Свернуть' : 'Дополнительно') + (filled ? ' · заполнено ' + filled : '')"
            @click="expanded = !expanded"
          />
          <TransitionGroup :css="motionAllowed()" name="crm" tag="div" class="flex flex-col gap-4">
            <div
              v-for="f in visible.filter(item => item.extra === group)"
              :key="f.id"
              :data-field="f.id"
              :data-error="attempted && errors[f.id] ? '' : undefined"
            >
              <B24FormField :label="f.label" :required="f.required" :error="attempted ? errors[f.id] : undefined">
                <template v-if="$slots.action" #hint>
                  <slot name="action" :label="f.label" />
                </template>
                <B24Input
                  v-model="values[f.id]"
                  :aria-label="f.label"
                  :required="f.required"
                  :type="f.id === 'email' ? 'email' : 'text'"
                  class="w-full"
                />
              </B24FormField>
            </div>
          </TransitionGroup>
        </template>
        <div class="mt-6 flex flex-wrap items-center gap-3">
          <B24Button :disabled="!!props.preview" type="submit" color="air-primary" label="Сохранить" />
          <span role="status">{{ saved && !props.preview ? 'Проверено локально' : '' }}</span>
        </div>
      </form>
    </B24Card>
    <B24PromoModal v-if="props.layout.promo" v-model:open="promo" title="Карточка готова" description="Это учебный пример. Данные остались в открытой форме." />
  </div>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .crm-move, .crm-enter-active { transition: transform .22s ease, opacity .2s ease; }
  .crm-enter-from { opacity: 0; transform: translateY(-6px); }
  .crm-enter-active { animation: mark .65s ease-out; }
  @keyframes mark {
    from { background: color-mix(in srgb, var(--ui-color-accent-main-primary) 15%, transparent); }
    to { background: transparent; }
  }
}
</style>
