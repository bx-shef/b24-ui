<script lang="ts">
import type { AppConfig } from '@nuxt/schema'
import type { FilterPreset, FilterSnapshot, PresetScope } from '../types/filter'
import type { ComponentConfig, SlotClass } from '../types/tv'
import theme from '#build/b24ui/preset-list'

type PresetList = ComponentConfig<typeof theme, AppConfig, 'presetList'>

export interface PresetListProps {
  items: FilterPreset[]
  /** The host edits a private variant of a catalog preset, never the shared record. */
  editPreset?: (preset: FilterPreset) => void
  scope: PresetScope
  draft: FilterSnapshot
  persistedPreset?: FilterPreset
  loading?: boolean
  disabled?: boolean
  error?: string
  class?: SlotClass
  b24ui?: PresetList['slots']
}

export interface PresetListEmits {
  'preset-save': [preset: FilterPreset, expectedRevision: number]
  'preset-delete': [preset: FilterPreset]
  'select': [preset: FilterPreset]
  'save': [preset: FilterPreset, expectedRevision: number]
  'remove': [preset: FilterPreset]
  'move': [preset: FilterPreset, targetIndex: number]
  'restore': []
  'reload': []
}
</script>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { tv } from '../utils/tv'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { builtInIcons } from '../dictionary/built-in-icons'
import { useThemeIcons } from '../composables/useThemeIcons'
import B24Button from './Button.vue'
import B24Icon from './Icon.vue'
import B24Input from './Input.vue'
import B24Modal from './Modal.vue'

const icons = useThemeIcons()

const _props = defineProps<PresetListProps>()
const props = useComponentProps('presetList', _props, theme)
const emit = defineEmits<PresetListEmits>()
const mode = ref<'copy' | 'rename' | 'delete' | 'restore'>()
const target = ref<FilterPreset>()
const name = ref('')
const managing = ref(false)
const dragged = ref<string>()
const over = ref<string>()
const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as PresetList['AppConfig']
const ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.presetList)({
  managing: managing.value,
  expanded: managing.value && !!props.editPreset
}))

function endDrag() {
  dragged.value = undefined
  over.value = undefined
}
const blocked = computed(() => props.loading || props.disabled || !!props.error)
function matchesScope(p: FilterPreset) {
  const { memberId, install, user, context, dataset, revision } = props.scope
  const s = p.scope
  return s.memberId === memberId && s.install === install && s.user === user && s.context === context && s.dataset === dataset && s.revision === revision
}
const scoped = computed(() => props.items.filter(matchesScope))
const personal = computed(() => scoped.value.filter(p => p.scope.kind === 'personal'))
const dragIndex = computed(() => personal.value.findIndex(p => p.id === dragged.value))
const kinds = { system: 'Системные', personal: 'Личные', shared: 'Общие' }
const groups = computed(() => Object.entries(kinds).map(([kind, title]) => ({
  title, items: scoped.value.filter(p => p.scope.kind === kind)
})).filter(group => group.items.length))
const selected = computed(() => personal.value.find(p => p.id === props.draft.presetId))
const current = computed(() => {
  const p = selected.value
  const saved = props.persistedPreset
  if (!p || !saved || !matchesScope(saved) || saved.scope.kind !== 'personal') return
  if (saved.id !== p.id || saved.revision !== p.revision || !saved.permissions.edit || !p.permissions.edit) return
  return p
})
const editing = computed(() => mode.value === 'copy' || mode.value === 'rename')
function close() {
  mode.value = undefined
  target.value = undefined
  name.value = ''
}
watch(() => {
  const { memberId, install, user, dataset, context, kind, revision } = props.scope
  return [memberId, install, user, dataset, context, kind, revision]
}, () => {
  endDrag()
  managing.value = false
  close()
})
watch(() => props.loading, (busy, before) => {
  if (before && !busy && !props.error) close()
})
function begin(action: typeof mode.value, preset?: FilterPreset) {
  if (blocked.value) return
  mode.value = action
  target.value = preset
  name.value = action === 'rename' ? preset!.name : ''
}
function save(p: FilterPreset) {
  if (blocked.value || !matchesScope(p) || !p.permissions.edit || p.scope.kind !== 'personal') return
  emit('preset-save', JSON.parse(JSON.stringify(p)), p.revision)
  emit('save', JSON.parse(JSON.stringify(p)), p.revision)
}
function snapshot() {
  const { applied, visibleFields, presetId } = props.draft
  const first = applied.conditions[0]
  // Unwrap only the single AND wrapper introduced by FilterPanel.select.
  return { visibleFields, applied: presetId && applied.logic === 'and' && applied.conditions.length === 1 && first && 'conditions' in first ? first : applied }
}
function submit() {
  if (!name.value.trim()) return
  if (mode.value === 'rename' && target.value) save({ ...target.value, name: name.value.trim() })
  if (mode.value === 'copy') {
    save({
      ...snapshot(), version: 1, id: crypto.randomUUID(), revision: 0, name: name.value.trim(),
      scope: props.scope, permissions: { edit: true, delete: true }
    })
  }
}
function move(p: FilterPreset, index: number) {
  if (mode.value || blocked.value || personal.value.some(item => !item.permissions.edit) || !p.permissions.edit || p.scope.kind !== 'personal' || index < 0 || index >= personal.value.length || personal.value[index]?.id === p.id) return
  emit('move', p, index)
}
function drop(index: number) {
  const source = personal.value.find(p => p.id === dragged.value)
  endDrag()
  if (source) move(source, index)
}
function canEdit(p: FilterPreset) {
  return !!props.editPreset && (p.scope.kind === 'system' || p.permissions.edit)
}
function choose(p: FilterPreset) {
  if (managing.value && canEdit(p)) props.editPreset?.(p)
  else emit('select', p)
}
function confirm() {
  if (blocked.value) return
  if (mode.value === 'restore') emit('restore')
  if (mode.value === 'delete' && target.value?.permissions.delete) {
    emit('preset-delete', JSON.parse(JSON.stringify(target.value)))
    emit('remove', target.value)
  }
}
</script>

<template>
  <section data-slot="presets" :class="ui.root({ class: [props.b24ui?.root, props.class] })" aria-label="Сохранённые фильтры" :aria-busy="props.loading">
    <p v-if="props.loading" role="status" data-slot="loading" :class="ui.loading({ class: props.b24ui?.loading })">
      Загрузка…
    </p>
    <div v-if="props.error" role="alert" data-slot="error" :class="ui.error({ class: props.b24ui?.error })">
      {{ props.error }}
      <B24Button data-slot="reload" size="sm" label="Обновить список" :disabled="props.disabled || props.loading" @click="emit('reload')" />
    </div>
    <p v-else-if="!scoped.length && !props.loading" data-slot="empty" :class="ui.empty({ class: props.b24ui?.empty })">
      Нет сохранённых фильтров
    </p>
    <p v-if="!props.error && !props.loading && props.persistedPreset && selected?.permissions.edit && !current" role="alert" data-slot="warning" :class="ui.warning({ class: props.b24ui?.warning })">
      Чтобы загрузить актуальные условия, выберите фильтр заново. Текущие условия можно сохранить как копию.
    </p>
    <div v-for="group in groups" :key="group.title" data-slot="group" :class="ui.group({ class: props.b24ui?.group })">
      <h3 data-slot="groupTitle" :class="ui.groupTitle({ class: props.b24ui?.groupTitle })">{{ group.title }}</h3>
      <div
        v-for="(p, index) in group.items"
        :key="p.id"
        data-slot="row"
        :class="ui.row({
          dragging: dragged === p.id,
          drop: dragged && over === p.id && dragIndex !== index ? (dragIndex > index ? 'before' : 'after') : undefined,
          class: props.b24ui?.row
        })"
        :draggable="p.scope.kind === 'personal' && p.permissions.edit && !blocked && !mode"
        @dragstart="dragged = p.id"
        @dragend="endDrag"
        @dragover.prevent="over = dragged && p.scope.kind === 'personal' ? p.id : undefined"
        @drop.prevent="p.scope.kind === 'personal' && drop(index)"
        @keydown.alt.up.stop.prevent="move(p, index - 1)"
        @keydown.alt.down.stop.prevent="move(p, index + 1)"
      >
        <B24Icon
          v-if="managing && p.scope.kind === 'personal' && p.permissions.edit"
          :name="icons.drag"
          data-slot="dragHandle"
          :class="ui.dragHandle({ class: props.b24ui?.dragHandle })"
          title="Потяните, чтобы изменить порядок"
          aria-hidden="true"
        />
        <B24Button
          size="lg"
          data-slot="item"
          :class="ui.item({ class: props.b24ui?.item })"
          :b24ui="{ baseLine: ui.itemBase({ class: props.b24ui?.itemBase }) }"
          :color="props.draft.presetId === p.id ? 'air-tertiary-accent' : 'air-tertiary-no-accent'"
          :aria-pressed="props.draft.presetId === p.id"
          :title="p.name"
          :disabled="blocked || !!mode"
          @click="choose(p)"
        >
          <span data-slot="label" :class="ui.label({ active: props.draft.presetId === p.id, class: props.b24ui?.label })">{{ p.name }}</span>
        </B24Button>
        <span
          v-if="p.isDefault && (!managing || p.scope.kind !== 'personal')"
          data-slot="pin"
          :class="ui.pin({ class: props.b24ui?.pin })"
          role="img"
          aria-label="По умолчанию"
          title="По умолчанию"
        >
          <B24Icon :name="builtInIcons.pin" data-slot="pinIcon" :class="ui.pinIcon({ class: props.b24ui?.pinIcon })" aria-hidden="true" />
        </span>
        <B24Button
          v-if="managing && canEdit(p) && p.scope.kind !== 'personal'"
          data-slot="editShared"
          size="sm"
          color="air-tertiary-no-accent"
          :icon="icons.edit"
          :aria-label="'Изменить ' + p.name"
          :disabled="blocked || !!mode"
          @click="choose(p)"
        />
        <div v-if="managing && p.scope.kind === 'personal'" data-slot="itemActions" :class="ui.itemActions({ class: props.b24ui?.itemActions })">
          <B24Button
            data-slot="pin"
            size="xss"
            :color="p.isDefault ? 'air-tertiary-accent' : 'air-tertiary-no-accent'"
            :icon="builtInIcons.pin"
            :aria-pressed="!!p.isDefault"
            :aria-label="(p.isDefault ? 'Открепить ' : 'Закрепить ') + p.name"
            :title="p.isDefault ? 'Снять выбор по умолчанию' : 'Выбрать по умолчанию'"
            :disabled="blocked || !!mode || !p.permissions.edit"
            @click="save({ ...p, pinned: !p.isDefault, isDefault: !p.isDefault })"
          />
          <B24Button
            data-slot="edit"
            size="xss"
            color="air-tertiary-no-accent"
            :icon="icons.edit"
            :title="props.editPreset ? 'Изменить фильтр' : 'Изменить название фильтра'"
            :aria-label="(props.editPreset ? 'Изменить ' : 'Переименовать ') + p.name"
            :disabled="blocked || !!mode || !p.permissions.edit"
            @click="props.editPreset ? choose(p) : begin('rename', p)"
          />
          <B24Button
            data-slot="delete"
            size="xss"
            color="air-tertiary-no-accent"
            :icon="icons.close"
            title="Удалить фильтр"
            :aria-label="'Удалить ' + p.name"
            :disabled="blocked || !!mode || !p.permissions.delete"
            @click="begin('delete', p)"
          />
        </div>
      </div>
    </div>
    <div v-if="editing" data-slot="editor" :class="ui.editor({ class: props.b24ui?.editor })" @keydown.esc.stop.prevent="close">
      <B24Input
        v-model="name"
        data-slot="name"
        autofocus
        aria-label="Название фильтра"
        placeholder="Название фильтра"
        :disabled="props.loading || props.disabled"
        @keydown.enter.stop.prevent="submit"
      />
      <div data-slot="editorActions" :class="ui.editorActions({ class: props.b24ui?.editorActions })">
        <B24Button
          data-slot="save"
          size="sm"
          label="Сохранить"
          color="air-primary"
          :disabled="blocked || !name.trim()"
          @click="submit"
        />
        <B24Button
          data-slot="cancel"
          size="sm"
          label="Отменить"
          color="air-tertiary"
          :disabled="props.loading"
          @click="close"
        />
      </div>
    </div>
    <div v-else :class="ui.actions({ class: props.b24ui?.actions })" data-slot="preset-actions">
      <B24Button
        v-if="!managing"
        size="sm"
        color="air-tertiary-no-accent"
        :icon="builtInIcons.plusOutline"
        :label="props.draft.presetId ? 'Сохранить копию' : 'Сохранить фильтр'"
        data-slot="action"
        :class="ui.action({ class: props.b24ui?.action })"
        :disabled="blocked"
        @click="begin('copy')"
      />
      <B24Button
        v-else
        size="sm"
        label="Вернуть по умолчанию"
        :icon="builtInIcons.undo"
        color="air-tertiary-no-accent"
        data-slot="action"
        :class="ui.action({ class: props.b24ui?.action })"
        :disabled="blocked || !personal.length || personal.some(p => !p.permissions.edit)"
        @click="begin('restore')"
      />
      <B24Button
        v-if="personal.length || managing || scoped.some(canEdit)"
        size="sm"
        color="air-tertiary-no-accent"
        :icon="builtInIcons.settings"
        data-slot="settings"
        :class="ui.settings({ class: props.b24ui?.settings })"
        aria-label="Настроить фильтр"
        title="Настроить фильтр"
        :aria-pressed="managing"
        :disabled="blocked"
        @click="managing = !managing"
      />
    </div>
    <B24Modal
      data-slot="confirmation"
      :open="mode === 'delete' || mode === 'restore'"
      :title="target ? 'Удалить фильтр «' + target.name + '»?' : 'Вернуть исходный порядок?'"
      :description="props.error || (target ? 'Восстановить фильтр будет нельзя.' : 'Фильтры будут отсортированы по названию. Выбор по умолчанию будет снят.')"
      :confirm="{ label: target ? 'Удалить' : 'Восстановить', cancel: 'Отмена', warning: !!target, loading: props.loading, disabled: blocked }"
      @update:open="value => !value && close()"
      @confirm="confirm"
    />
  </section>
</template>
