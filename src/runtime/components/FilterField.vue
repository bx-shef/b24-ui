<script lang="ts">
import type { EntityOption, EntityRef, FieldSchema, FilterCondition, FilterOperator, FilterPeriod, FilterScalar, FilterValue } from '../types/filter'

export interface FilterFieldProps {
  field: FieldSchema
  modelValue?: FilterCondition
  disabled?: boolean
  loading?: boolean
  error?: string
  locale?: string
  timezone?: string
  class?: any
}
export interface FilterFieldEmits {
  'update:modelValue': [value: FilterCondition | undefined]
  'invalid': [reason: string | undefined]
}
</script>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { parseDate } from '@internationalized/date'
import { useComponentProps } from '../composables/useComponentProps'
import { tv } from '../utils/tv'
import { currencies, labels, OperatorCodec, operators } from '../utils/operatorCodec'
import { entityKey, entityRef, validEntityRef } from '../utils/entitySelection'
import { periods } from '../utils/filterPeriod'
import theme from '../theme/filter-field'
import B24Input from './Input.vue'
import B24InputNumber from './InputNumber.vue'
import B24InputDate from './InputDate.vue'
import B24Select from './Select.vue'
import B24SelectMenu from './SelectMenu.vue'
import B24Button from './Button.vue'
import B24DropdownMenu from './DropdownMenu.vue'
import icons from '../dictionary/components'

const _props = withDefaults(defineProps<FilterFieldProps>(), { locale: 'ru-RU', timezone: 'UTC' })
const props = useComponentProps('filterField', _props)
const emit = defineEmits<FilterFieldEmits>()
const ui = computed(() => tv(theme)())
const choices = computed(() => operators(props.field).map(value => ({ value, label: labels[value] })))
const primary = computed(() => choices.value.filter(item => item.value !== 'empty' && item.value !== 'filled'))
const help = ref(false)
const hint = computed(() => {
  if (props.field.type === 'date' || props.field.type === 'datetime') return 'Выберите период или точную дату. «Любая дата» снимает условие.'
  if (['number', 'integer', 'decimal', 'money'].includes(props.field.type)) return 'Выберите доступное сравнение и укажите число. Ноль учитывается как значение.'
  return undefined
})
function toggleHelp() {
  help.value = !help.value
}
const actions = computed(() => {
  const conditions = choices.value
    .filter(item => item.value === 'empty' || item.value === 'filled')
    .map(item => ({ label: item.label, onSelect: () => change(item.value) }))
  const extra: typeof conditions = []
  if (props.modelValue || issue.value) extra.push({ label: 'Сбросить', onSelect: clear })
  if (conditions.length || hint.value) extra.push({ label: 'Как это работает', onSelect: toggleHelp })
  return [conditions, extra].filter(group => group.length)
})
const menu = computed(() => ({ content: ui.value.popup(), viewport: ui.value.viewport(), item: ui.value.option() }))
const codes = computed(() => currencies(props.field))
const options = computed(() => props.field.options?.map(({ label, disabled }, index) => ({ value: String(index), label, disabled })) ?? [])
const dates = Object.entries(periods).map(([value, label]) => ({ value, label }))
const op = ref<FilterOperator>('=')
const raw = ref(['', ''])
const currency = ref('')
const period = ref<FilterPeriod>({ period: 'any', timezone: props.timezone })
const issue = ref<string>()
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
watch(() => props.modelValue || issue.value ? message.value || (props.loading ? 'Загрузка…' : undefined) : undefined, v => emit('invalid', v), { immediate: true })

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
watch(() => [props.field, props.modelValue, props.timezone, props.locale] as const, ([field, model]) => {
  help.value = false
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
function change(operator: FilterOperator) {
  reset(operator)
  if (operator === 'empty' || operator === 'filled') commit(null)
  else if (props.modelValue) issue.value = 'Укажите новое значение или сбросьте условие'
}
function input() {
  if (props.field.type === 'string') return commit(raw.value[0])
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
function date(change: Partial<FilterPeriod>) {
  period.value = change.period ? { period: change.period, timezone: props.timezone } : { ...period.value, ...change }
  commit(period.value.period === 'any' ? undefined : period.value)
}
function clear() {
  reset(primary.value[0]?.value ?? choices.value[0]?.value ?? '=')
  commit()
}
</script>

<template>
  <fieldset data-slot="root" :class="ui.root({ class: props.class })" :disabled="locked" :aria-busy="props.loading">
    <legend data-slot="label" :class="ui.label()">
      {{ props.field.title }}
    </legend>
    <div v-if="!unavailable" data-slot="row" :class="ui.row()">
      <div :class="ui.controls()">
        <B24Select
          v-if="primary.length > 1 || op === 'empty' || op === 'filled'"
          size="lg"
          :class="ui.control()"
          :b24ui="{ ...menu, root: op === 'empty' || op === 'filled' ? ui.input() : ui.operator() }"
          :model-value="op"
          :items="op === 'empty' || op === 'filled' ? choices : primary"
          :disabled="locked"
          aria-label="Условие"
          @update:model-value="change"
        />
        <B24Button v-if="!props.modelValue && (op === 'empty' || op === 'filled')" label="Выбрать" :disabled="locked" @click="commit(null)" />
        <span v-if="props.modelValue?.value === null && op !== 'empty' && op !== 'filled'">null</span>
        <template v-if="op !== 'empty' && op !== 'filled'">
          <B24Select
            v-if="props.field.type === 'boolean' || op === 'exists'"
            size="lg"
            :class="ui.control()"
            :b24ui="{ ...menu, root: ui.input() }"
            :items="['Не указан', ...(op === 'exists' ? ['Есть связь', 'Нет связи'] : ['Да', 'Нет'])]"
            :model-value="props.modelValue?.value === true ? (op === 'exists' ? 'Есть связь' : 'Да') : props.modelValue?.value === false ? (op === 'exists' ? 'Нет связи' : 'Нет') : 'Не указан'"
            :aria-label="props.field.title"
            :disabled="locked"
            @update:model-value="commit($event === 'Не указан' ? undefined : ['Да', 'Есть связь'].includes($event))"
          />
          <template v-else-if="props.field.type === 'enum'">
            <B24SelectMenu
              v-if="options.length"
              :model-value="multi ? indices : indices[0]"
              :items="options"
              value-key="value"
              :multiple="multi"
              :aria-label="props.field.title"
              :disabled="locked"
              size="lg"
              :b24ui="{ root: ui.input() }"
              :class="ui.control()"
              @update:model-value="choose"
            />
            <span v-else-if="!props.loading && !props.error" role="status">Нет вариантов</span>
            <template v-if="multi">
              <B24Button
                v-for="id in indices"
                :key="id"
                size="sm"
                :label="options[Number(id)]?.label + ' ×'"
                :disabled="locked"
                @click="choose(indices.filter(i => i !== id))"
              />
            </template>
          </template>
          <slot
            v-else-if="props.field.type === 'entity'"
            name="entity"
            :field="props.field"
            :value="entities"
            :multiple="multi"
            :update="updateEntities"
          >
            <span role="status">Нет поставщика вариантов</span>
          </slot>
          <template v-else-if="props.field.type === 'date' || props.field.type === 'datetime'">
            <B24Select
              size="lg"
              :class="ui.control()"
              :b24ui="{ ...menu, root: 'w-full' }"
              :items="dates"
              :model-value="period.period"
              :aria-label="props.field.title"
              :disabled="locked"
              @update:model-value="date({ period: $event })"
            />
            <B24InputNumber
              v-if="['lastN', 'nextN'].includes(period.period)"
              :model-value="period.n"
              :min="1"
              aria-label="Количество дней"
              :disabled="locked"
              @update:model-value="date({ n: $event })"
            />
            <B24InputNumber
              v-if="['year', 'month', 'quarter'].includes(period.period)"
              :model-value="period.year"
              :min="1"
              :max="9999"
              aria-label="Год"
              :disabled="locked"
              @update:model-value="date({ year: $event })"
            />
            <B24InputNumber
              v-if="period.period === 'month'"
              :model-value="period.month"
              :min="1"
              :max="12"
              aria-label="Месяц"
              :disabled="locked"
              @update:model-value="date({ month: $event })"
            />
            <B24InputNumber
              v-if="period.period === 'quarter'"
              :model-value="period.quarter"
              :min="1"
              :max="4"
              aria-label="Квартал"
              :disabled="locked"
              @update:model-value="date({ quarter: $event })"
            />
            <B24InputDate
              v-if="['exact', 'range'].includes(period.period)"
              :model-value="period.start ? parseDate(period.start) : undefined"
              :locale="props.locale"
              aria-label="Начало"
              :disabled="locked"
              @update:model-value="date({ start: $event?.toString() })"
            />
            <B24InputDate
              v-if="period.period === 'range'"
              :model-value="period.end ? parseDate(period.end) : undefined"
              :locale="props.locale"
              aria-label="Конец"
              :disabled="locked"
              @update:model-value="date({ end: $event?.toString() })"
            />
          </template>
          <template v-else>
            <B24Input
              v-for="i in (op === 'between' ? 2 : 1)"
              :key="i"
              v-model="raw[i - 1]"
              size="lg"
              :b24ui="{ base: ui.control() }"
              :class="ui.input({ class: props.field.type !== 'string' && op !== 'between' && 'basis-20' })"
              :disabled="locked"
              :aria-label="i === 1 ? props.field.title : 'До'"
              :inputmode="props.field.type === 'string' ? 'text' : 'decimal'"
              @update:model-value="input"
            />
            <B24Select
              v-if="props.field.type === 'money'"
              v-model="currency"
              :items="codes"
              aria-label="Валюта"
              :disabled="locked"
              @update:model-value="input"
            />
          </template>
        </template>
      </div>
      <B24DropdownMenu v-if="actions.length" :items="actions" :content="{ align: 'end' }">
        <B24Button
          :icon="icons.ellipsis"
          :aria-label="'Дополнительные условия: ' + props.field.title"
          :class="ui.menu()"
          color="air-tertiary-no-accent"
          :disabled="locked"
        />
      </B24DropdownMenu>
    </div>
    <span v-if="help" class="text-sm text-description" role="status">
      {{ hint || '«Не заполнено» и «Заполнено» проверяют наличие значения. Сброс удаляет условие из фильтра.' }}
    </span>
    <span v-if="props.loading" role="status">Загрузка…</span>
    <span v-if="message" data-slot="error" role="alert" :class="ui.error()">{{ message }}</span>
  </fieldset>
</template>
