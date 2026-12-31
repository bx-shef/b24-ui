<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/filter-field'
import type { ComponentConfig, SlotClass } from '../types/tv'
import type { EntityOption, EntityRef, FieldSchema, FilterCondition, FilterOperator, FilterPeriod, FilterScalar, FilterValue } from '../types/filter'

type FilterField = ComponentConfig<typeof theme, AppConfig, 'filterField'>

export interface FilterFieldProps {
  class?: SlotClass
  b24ui?: FilterField['slots']
  field: FieldSchema
  modelValue?: FilterCondition
  disabled?: boolean
  loading?: boolean
  error?: string
  locale?: string
  timezone?: string
}
export interface FilterFieldEmits {
  'update:modelValue': [value: FilterCondition | undefined]
  'invalid': [reason: string | undefined]
}

export interface FilterFieldSlots {
  entity?(props: {
    b24ui: FilterField['b24ui']
    field: FieldSchema
    value: EntityOption[]
    multiple: boolean
    update: (values: EntityOption[]) => void
  }): VNode[]
}
</script>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { parseDate, today } from '@internationalized/date'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { tv } from '../utils/tv'
import { currencies, labels, OperatorCodec, operators } from '../utils/operatorCodec'
import { entityKey, entityRef, validEntityRef } from '../utils/entitySelection'
import { periods } from '../utils/filterPeriod'
import B24Input from './Input.vue'
import B24DateTimePicker from './DateTimePicker.vue'
import B24InputNumber from './InputNumber.vue'
import B24Select from './Select.vue'
import B24SelectMenu from './SelectMenu.vue'
import B24Button from './Button.vue'
import B24DropdownMenu from './DropdownMenu.vue'
import { useThemeIcons } from '../composables/useThemeIcons'

const icons = useThemeIcons()

const _props = withDefaults(defineProps<FilterFieldProps>(), { locale: 'ru-RU', timezone: 'UTC' })
const props = useComponentProps('filterField', _props, theme)
defineSlots<FilterFieldSlots>()
const emit = defineEmits<FilterFieldEmits>()
const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as FilterField['AppConfig']
const ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.filterField)())
const choices = computed(() => operators(props.field).map(value => ({ value, label: labels[value] })))
const listField = computed(() => ['enum', 'entity', 'boolean'].includes(props.field.type))
const primary = computed(() => listField.value ? choices.value : choices.value.filter(item => item.value !== 'empty' && item.value !== 'filled'))
const actions = computed(() => {
  if (listField.value) return []
  const conditions = choices.value
    .filter(item => item.value === 'empty' || item.value === 'filled')
    .map(item => ({ label: item.label, onSelect: () => change(item.value) }))
  const help = [{ label: 'Как это работает', to: 'https://helpdesk.bitrix24.ru/open/25505108/', target: '_blank' as const }]
  return conditions.length ? [conditions, help] : [help]
})
const menu = computed(() => ({ content: ui.value.popup({ class: props.b24ui?.popup }), viewport: ui.value.viewport({ class: props.b24ui?.viewport }), item: ui.value.option({ class: props.b24ui?.option }) }))
const codes = computed(() => currencies(props.field))
const options = computed(() => props.field.options?.map(({ label, disabled }, index) => ({ value: String(index), label, disabled })) ?? [])
const dates = Object.entries(periods).map(([value, label]) => ({ value, label }))
const op = ref<FilterOperator>('=')
const raw = ref(['', ''])
const currency = ref('')
const period = ref<FilterPeriod>({ period: 'any', timezone: props.timezone })
const issue = ref<string>()
const pendingPeriod = computed(() => {
  const { period: kind, n, year, month, quarter, start, end } = period.value
  if (kind === 'lastN' || kind === 'nextN') return n === undefined
  if (kind === 'year') return year === undefined
  if (kind === 'month') return month === undefined || year === undefined
  if (kind === 'quarter') return quarter === undefined || year === undefined
  if (kind === 'exact') return !start
  return kind === 'range' && (!start || !end)
})
const unavailable = computed(() => {
  if (!choices.value.length) return props.field.reason || 'Фильтрация недоступна'
  if (props.field.type === 'money' && !codes.value.length) return 'Валюта не задана'
  return undefined
})
const message = computed(() => props.error || unavailable.value || issue.value)
const locked = computed(() => props.disabled || props.loading || !!props.error || !!unavailable.value)
const selected = computed(() => {
  const v = props.modelValue?.value
  return Array.isArray(v) ? v : v === undefined ? [] : [v]
})
const indices = computed(() => options.value.filter(o => selected.value.includes(props.field.options![Number(o.value)]!.value)).map(o => o.value))
const multi = computed(() => op.value === 'in' || op.value === 'notIn')
// This cache belongs to the mounted editor, never to a condition or preset.
const entityLabels = ref(new Map<string, string>())
watch(() => [props.field.key, props.field.entityType, props.field.type] as const, (next, prev) => {
  if (next.some((part, i) => part !== prev[i])) entityLabels.value.clear()
})
watch(() => props.modelValue, (model) => {
  if (!model) entityLabels.value.clear()
})
const entities = computed(() => !multi.value && selected.value.length > 1
  ? []
  : selected.value.flatMap(item => item && typeof item === 'object' && 'id' in item && validEntityRef(item, props.field)
      ? [{ ...entityRef(item), label: entityLabel(item) }]
      : []))
function entityLabel(item: EntityRef) {
  const key = entityKey(item)
  const option = props.field.options?.find(({ value, disabled }) => !disabled && value && typeof value === 'object' && 'id' in value && entityKey(value) === key)
  return option?.label || entityLabels.value.get(key) || ('label' in item && typeof item.label === 'string' && item.label) || String(item.id)
}
watch(() => {
  if (!props.modelValue && !issue.value && !pendingPeriod.value) return
  return message.value || (props.loading ? 'Загрузка…' : pendingPeriod.value ? 'Выберите период' : undefined)
}, v => emit('invalid', v), { immediate: true })

function reset(operator: FilterOperator) {
  op.value = operator
  issue.value = undefined
  raw.value = ['', '']
  currency.value = codes.value[0] ?? ''
  period.value = { period: 'any', timezone: props.timezone }
}
function display(v: FilterScalar) {
  if (v && typeof v === 'object' && 'amount' in v) {
    currency.value = v.currency
    return v.amount
  }
  return String(v ?? '')
}
let clearingValue = false
watch(() => [props.field, props.modelValue, props.timezone, props.locale] as const, ([field, model]) => {
  if (clearingValue && !model) return
  reset(model?.operator ?? primary.value[0]?.value ?? choices.value[0]?.value ?? '=')
  if (!model) return
  try {
    const { value } = OperatorCodec.decode(field, model, props.locale)
    if (value && typeof value === 'object' && 'period' in value) period.value = { ...value }
    else if (value && typeof value === 'object' && 'from' in value) raw.value = [display(value.from), display(value.to)]
    else if (!Array.isArray(value)) raw.value[0] = display(value)
  } catch {
    issue.value = 'Проверьте сохранённое условие'
  }
}, { immediate: true, deep: true })

function commit(value?: FilterValue, options?: EntityOption[]) {
  if (locked.value) return
  try {
    const condition = value === undefined ? undefined : OperatorCodec.encode(props.field, op.value, value, props.locale)
    if (options) entityLabels.value = new Map(options.map(item => [entityKey(item), item.label]))
    else entityLabels.value.clear()
    issue.value = undefined
    emit('update:modelValue', condition)
  } catch (error) {
    issue.value = error instanceof RangeError ? 'Проверьте период' : (error as Error).message
  }
}
const booleanItems = computed(() => {
  const items: { label: string, value: string, operator?: FilterOperator, flag?: boolean | null }[] = [
    { label: 'Не учитывать', value: 'any' }
  ]
  for (const { value: operator, label } of choices.value) {
    if (operator === 'empty' || operator === 'filled') items.push({ value: operator, label, operator, flag: null })
    if (operator === '=' || operator === '!=') {
      for (const flag of [true, false]) {
        const text = flag ? 'Да' : 'Нет'
        items.push({ value: operator + flag, label: operator === '=' ? text : 'Не равно «' + text + '»', operator, flag })
      }
      if (props.field.validation?.nullable) {
        items.push({ value: operator + 'null', label: operator === '=' ? 'Без значения' : 'Со значением', operator, flag: null })
      }
    }
  }
  return items
})
const booleanValue = computed(() => booleanItems.value.find(item =>
  item.operator === props.modelValue?.operator && item.flag === props.modelValue?.value)?.value)
function chooseBoolean(key: string) {
  const item = booleanItems.value.find(item => item.value === key)
  if (!item) return
  if (item.operator) reset(item.operator)
  commit(item.flag)
}
function change(operator: FilterOperator) {
  reset(operator)
  if (operator === 'empty' || operator === 'filled') commit(null)
  else if (props.modelValue) issue.value = 'Укажите новое значение или сбросьте условие'
}
// Removing the condition must not reset the operator while the user is editing.
function clearValue() {
  clearingValue = true
  commit()
  nextTick(() => {
    clearingValue = false
  })
}
function input() {
  if (props.field.type === 'string') return commit(raw.value[0])
  if (raw.value[0] === '' && (op.value !== 'between' || raw.value[1] === '')) return clearValue()
  function number(text: string) {
    const value = text.replace(',', '.')
    if (props.field.type === 'money') return { amount: value, currency: currency.value }
    if (props.field.type === 'decimal') return value
    const pattern = props.field.type === 'number' ? /^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i : /^-?\d+(?:\.\d+)?$/
    return pattern.test(value) ? Number(value) : NaN
  }
  const from = number(raw.value[0]!)
  commit(op.value === 'between' ? { from, to: number(raw.value[1]!) } : from)
}
function updateEntities(values: EntityOption[]) {
  if (!values.length) return commit()
  if (!multi.value && values.length !== 1) {
    issue.value = 'Выберите одну сущность'
    return
  }
  commit(multi.value ? values : values[0], values)
}
function choose(index: string | string[]) {
  const values = [index].flat().map(i => props.field.options![Number(i)]!.value)
  commit(values.length && multi.value ? values : values[0])
}
const nextYear = { 'color': 'air-tertiary-no-accent' as const, 'aria-label': 'Следующий год' }
const previousYear = { 'color': 'air-tertiary-no-accent' as const, 'aria-label': 'Предыдущий год' }
const dayCount = computed(() => ['lastN', 'nextN'].includes(period.value.period))
const calendarPart = computed(() => ['month', 'quarter'].includes(period.value.period))
const months = computed(() => {
  const format = new Intl.DateTimeFormat(props.locale, { month: 'long', timeZone: 'UTC' })
  return Array.from({ length: 12 }, (_, index) => {
    const name = format.format(new Date(Date.UTC(2024, index, 1)))
    return { value: index + 1, label: name.charAt(0).toLocaleUpperCase(props.locale) + name.slice(1) }
  })
})
const quarters = ['I', 'II', 'III', 'IV'].map((name, index) => ({ value: index + 1, label: name + ' квартал' }))

function date(change: Partial<FilterPeriod>) {
  if (locked.value) return
  const value: FilterPeriod = change.period ? { period: change.period, timezone: props.timezone } : { ...period.value, ...change }
  if (change.period && ['year', 'month', 'quarter'].includes(change.period)) {
    try {
      value.year = today(props.timezone).year
    } catch {
      issue.value = 'Проверьте часовой пояс'
      return
    }
  }
  period.value = value
  if (pendingPeriod.value) {
    // A new, incomplete period must not leave the previous condition active.
    issue.value = undefined
    if (props.modelValue) clearValue()
    return
  }
  commit(value.period === 'any' ? undefined : value)
}
</script>

<template>
  <fieldset data-slot="root" :class="ui.root({ class: [props.b24ui?.root, props.class] })" :disabled="locked" :aria-busy="props.loading">
    <legend data-slot="label" :class="ui.label({ class: props.b24ui?.label })">
      {{ props.field.title }}
    </legend>
    <div v-if="!unavailable" data-slot="row" :class="ui.row({ class: props.b24ui?.row })">
      <div data-slot="controls" :class="ui.controls({ class: props.b24ui?.controls })">
        <B24Select
          v-if="props.field.type === 'boolean'"
          data-slot="boolean"
          size="lg"
          :class="ui.control({ class: props.b24ui?.control })"
          :b24ui="{ ...menu, root: ui.input({ class: props.b24ui?.input }) }"
          :items="booleanItems"
          :model-value="booleanValue"
          :aria-label="props.field.title"
          :disabled="locked"
          @update:model-value="chooseBoolean"
        />
        <B24Select
          v-else-if="primary.length > 1 || op === 'empty' || op === 'filled'"
          data-slot="operator"
          size="lg"
          :class="ui.control({ class: props.b24ui?.control })"
          :b24ui="{ ...menu, root: op === 'empty' || op === 'filled' ? ui.input({ class: props.b24ui?.input }) : ui.operator({ class: props.b24ui?.operator }) }"
          :model-value="op"
          :items="op === 'empty' || op === 'filled' ? choices : primary"
          :disabled="locked"
          aria-label="Условие"
          @update:model-value="change"
        />
        <B24Button v-if="props.field.type !== 'boolean' && !props.modelValue && (op === 'empty' || op === 'filled')" data-slot="clear" label="Выбрать" :disabled="locked" @click="commit(null)" />
        <template v-if="props.field.type !== 'boolean' && op !== 'empty' && op !== 'filled'">
          <B24Select
            v-if="op === 'exists'"
            data-slot="exists"
            size="lg"
            :class="ui.control({ class: props.b24ui?.control })"
            :b24ui="{ ...menu, root: ui.input({ class: props.b24ui?.input }) }"
            :items="['Не указан', 'Есть связь', 'Нет связи']"
            :model-value="props.modelValue?.value === true ? 'Есть связь' : props.modelValue?.value === false ? 'Нет связи' : 'Не указан'"
            :aria-label="props.field.title"
            :disabled="locked"
            @update:model-value="commit($event === 'Не указан' ? undefined : $event === 'Есть связь')"
          />
          <template v-else-if="props.field.type === 'enum'">
            <B24SelectMenu
              v-if="options.length"
              data-slot="options"
              :model-value="multi ? indices : indices[0]"
              :items="options"
              :search-input="{ placeholder: 'Поиск' }"
              value-key="value"
              :multiple="multi"
              :aria-label="props.field.title"
              :disabled="locked"
              size="lg"
              :b24ui="{ root: ui.input({ class: props.b24ui?.input }), base: multi ? 'h-auto min-h-[38px]' : undefined }"
              :class="ui.control({ class: props.b24ui?.control })"
              @update:model-value="choose"
            >
              <template v-if="multi" #default>
                <span data-slot="chips" class="flex min-w-0 flex-1 flex-wrap gap-1 py-1">
                  <span
                    v-for="id in indices"
                    :key="id"
                    data-slot="chip"
                    :class="ui.chip({ class: props.b24ui?.chip })"
                  >
                    <span data-slot="chipLabel" class="truncate">{{ options[Number(id)]?.label }}</span>
                    <span
                      data-slot="removeChip"
                      role="button"
                      tabindex="0"
                      :aria-label="'Убрать ' + options[Number(id)]?.label"
                      @pointerdown.stop.prevent
                      @click.stop="choose(indices.filter(i => i !== id))"
                      @keydown.enter.stop.prevent="choose(indices.filter(i => i !== id))"
                      @keydown.space.stop.prevent="choose(indices.filter(i => i !== id))"
                    >×</span>
                  </span>
                </span>
              </template>
            </B24SelectMenu>
            <span v-else-if="!props.loading && !props.error" data-slot="noOptions" role="status">Нет вариантов</span>
          </template>
          <slot
            v-else-if="props.field.type === 'entity'"
            name="entity"
            :b24ui="ui"
            :field="props.field"
            :value="entities"
            :multiple="multi"
            :update="updateEntities"
          >
            <span data-slot="missingProvider" role="status">Нет поставщика вариантов</span>
          </slot>
          <template v-else-if="props.field.type === 'date' || props.field.type === 'datetime'">
            <div data-slot="periodRow" :class="ui.periodRow({ class: [(dayCount || calendarPart || ['year', 'exact', 'range'].includes(period.period)) && ui.pair({ class: props.b24ui?.pair }), props.b24ui?.periodRow] })">
              <B24Select
                data-slot="period"
                size="lg"
                :class="ui.control({ class: props.b24ui?.control })"
                :b24ui="{ ...menu, root: calendarPart || period.period === 'range' ? 'col-span-2 min-w-0 w-full' : 'min-w-0 w-full' }"
                :items="dates"
                :model-value="period.period"
                :aria-label="props.field.title"
                :disabled="locked"
                @update:model-value="date({ period: $event })"
              />
              <B24Input
                v-if="dayCount"
                data-slot="days"
                type="number"
                inputmode="numeric"
                size="lg"
                :class="ui.parameter({ class: props.b24ui?.parameter })"
                :b24ui="{ base: ui.spinner({ class: props.b24ui?.spinner }) }"
                :model-value="period.n"
                :min="1"
                :step="1"
                aria-label="Количество дней"
                :disabled="locked"
                @update:model-value="date({ n: typeof $event === 'number' ? $event : undefined })"
              />
              <B24Select
                v-if="calendarPart"
                data-slot="calendarPart"
                size="lg"
                :class="ui.control({ class: props.b24ui?.control })"
                :b24ui="{ ...menu, root: 'min-w-0 w-full' }"
                :items="period.period === 'month' ? months : quarters"
                :model-value="period.period === 'month' ? period.month : period.quarter"
                :placeholder="period.period === 'month' ? 'Месяц' : 'Квартал'"
                :aria-label="period.period === 'month' ? 'Месяц' : 'Квартал'"
                :disabled="locked"
                @update:model-value="date(period.period === 'month' ? { month: $event } : { quarter: $event })"
              />
              <B24InputNumber
                v-if="calendarPart || period.period === 'year'"
                data-slot="year"
                orientation="horizontal"
                :increment="nextYear"
                :decrement="previousYear"
                size="lg"
                :class="ui.parameter({ class: props.b24ui?.parameter })"
                :model-value="period.year"
                :format-options="{ useGrouping: false }"
                :min="1"
                :max="9999"
                :locale="props.locale"
                placeholder="Год"
                aria-label="Год"
                :disabled="locked"
                @update:model-value="date({ year: typeof $event === 'number' ? $event : undefined })"
              />
              <B24DateTimePicker
                v-if="period.period === 'exact' || period.period === 'range'"
                :key="period.period"
                data-slot="start"
                date-only
                hide-presets
                size="lg"
                :class="ui.parameter({ class: props.b24ui?.parameter })"
                :placeholder="period.period === 'range' ? 'Начало' : 'Выбрать дату'"
                :model-value="period.start ? parseDate(period.start) : undefined"
                :locale="props.locale"
                :format="{ day: '2-digit', month: '2-digit', year: 'numeric' }"
                :disabled="locked"
                @update:model-value="date({ start: $event?.toString() })"
              />
              <B24DateTimePicker
                v-if="period.period === 'range'"
                data-slot="end"
                date-only
                hide-presets
                size="lg"
                :class="ui.parameter({ class: props.b24ui?.parameter })"
                placeholder="Конец"
                :model-value="period.end ? parseDate(period.end) : undefined"
                :locale="props.locale"
                :format="{ day: '2-digit', month: '2-digit', year: 'numeric' }"
                :disabled="locked"
                @update:model-value="date({ end: $event?.toString() })"
              />
            </div>
          </template>
          <template v-else>
            <B24Input
              v-for="i in (op === 'between' ? 2 : 1)"
              :key="i"
              v-model="raw[i - 1]"
              data-slot="input"
              size="lg"
              :b24ui="{ base: ui.control({ class: props.b24ui?.control }) }"
              :class="ui.input({ class: [props.field.type !== 'string' && op !== 'between' && 'basis-20', props.b24ui?.input] })"
              :disabled="locked"
              :aria-label="i === 1 ? props.field.title : 'До'"
              :inputmode="props.field.type === 'string' ? 'text' : 'decimal'"
              @update:model-value="input"
            />
            <B24Select
              v-if="props.field.type === 'money'"
              v-model="currency"
              data-slot="currency"
              :items="codes"
              aria-label="Валюта"
              :disabled="locked"
              @update:model-value="input"
            />
          </template>
        </template>
      </div>
      <B24DropdownMenu v-if="actions.length" data-slot="menu" :items="actions" :content="{ align: 'end' }">
        <B24Button
          data-slot="menuTrigger"
          :icon="icons.ellipsis"
          :aria-label="'Дополнительные условия: ' + props.field.title"
          :class="ui.menu({ class: props.b24ui?.menu })"
          color="air-tertiary-no-accent"
          :disabled="locked"
        />
      </B24DropdownMenu>
    </div>
    <span v-if="props.loading" data-slot="loading" role="status">Загрузка…</span>
    <span v-if="message" data-slot="error" role="alert" :class="ui.error({ class: props.b24ui?.error })">{{ message }}</span>
  </fieldset>
</template>
