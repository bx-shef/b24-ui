<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { FilterPreset, FilterSnapshot, PresetScope } from '../types/filter'
import { builtInIcons } from '../dictionary/built-in-icons'
import icons from '../dictionary/components'
import B24Button from './Button.vue'
import B24DropdownMenu from './DropdownMenu.vue'
import B24Icon from './Icon.vue'
import B24Input from './Input.vue'
import B24Modal from './Modal.vue'

const props = defineProps<{
  items: FilterPreset[]
  /** The host edits a private variant of a catalog preset, never the shared record. */
  editPreset?: (preset: FilterPreset) => void
  scope: PresetScope
  draft: FilterSnapshot
  persistedPreset?: FilterPreset
  loading?: boolean
  disabled?: boolean
  error?: string
}>()
const emit = defineEmits<{
  select: [preset: FilterPreset]
  save: [preset: FilterPreset, expectedRevision: number]
  remove: [preset: FilterPreset]
  move: [preset: FilterPreset, targetIndex: number]
  restore: []
  reload: []
}>()
const mode = ref<'copy' | 'rename' | 'delete' | 'restore'>()
const target = ref<FilterPreset>()
const name = ref('')
const managing = ref(false)
const dragged = ref<string>()
const over = ref<string>()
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
function actions(p: FilterPreset, index: number) {
  return [
    { label: p.pinned ? 'Открепить' : 'Закрепить', disabled: !p.permissions.edit, onSelect: () => save({ ...p, pinned: !p.pinned }) },
    { label: p.isDefault ? 'Снять выбор по умолчанию' : 'Выбрать по умолчанию', disabled: !p.permissions.edit, onSelect: () => save({ ...p, isDefault: !p.isDefault }) },
    { label: 'Выше', disabled: !index || !p.permissions.edit, onSelect: () => move(p, index - 1) },
    { label: 'Ниже', disabled: index === personal.value.length - 1 || !p.permissions.edit, onSelect: () => move(p, index + 1) },
    { label: 'Переименовать', disabled: !p.permissions.edit, onSelect: () => begin('rename', p) },
    { label: 'Удалить', disabled: !p.permissions.delete, onSelect: () => begin('delete', p) }
  ]
}
function confirm() {
  if (blocked.value) return
  if (mode.value === 'restore') emit('restore')
  if (mode.value === 'delete' && target.value?.permissions.delete) emit('remove', target.value)
}
</script>

<template>
  <section data-slot="presets" class="flex h-full min-w-0 flex-col gap-1" aria-label="Сохранённые фильтры" :aria-busy="loading">
    <p v-if="loading" role="status">
      Загрузка…
    </p>
    <div v-if="error" role="alert" class="wrap-anywhere">
      {{ error }}
      <B24Button size="sm" label="Обновить список" :disabled="disabled || loading" @click="emit('reload')" />
    </div>
    <p v-else-if="!scoped.length && !loading">
      Нет сохранённых фильтров
    </p>
    <p v-if="!error && selected?.permissions.edit && !current" role="alert">
      Версия фильтра не подтверждена. Сохраните копию или выберите фильтр заново.
    </p>
    <div v-for="group in groups" :key="group.title" data-slot="group" :class="{ '-ms-4 -me-3': managing && editPreset }">
      <h3 class="sr-only">{{ group.title }}</h3>
      <div
        v-for="(p, index) in group.items"
        :key="p.id"
        data-slot="row"
        class="flex min-w-0 items-center gap-0.5"
        :class="{
          'opacity-50': dragged === p.id,
          'border-t-2 border-(--ui-color-accent-main-primary)': dragged && over === p.id && dragIndex > index,
          'border-b-2 border-(--ui-color-accent-main-primary)': dragged && over === p.id && dragIndex < index
        }"
        :draggable="p.scope.kind === 'personal' && p.permissions.edit && !blocked && !mode"
        @dragstart="dragged = p.id"
        @dragend="endDrag"
        @dragover.prevent="over = dragged && p.scope.kind === 'personal' ? p.id : undefined"
        @drop.prevent="p.scope.kind === 'personal' && drop(index)"
        @keydown.alt.up.stop.prevent="move(p, index - 1)"
        @keydown.alt.down.stop.prevent="move(p, index + 1)"
      >
        <B24Icon v-if="managing && p.scope.kind === 'personal' && p.permissions.edit" :name="icons.drag" class="size-4 shrink-0 cursor-grab text-muted" title="Потяните, чтобы изменить порядок" aria-hidden="true" />
        <B24Button
          size="lg"
          class="min-w-0 flex-1"
          :class="{ 'basis-0': managing }"
          :b24ui="{ baseLine: managing ? 'justify-start px-0.5' : 'justify-start px-2' }"
          :color="draft.presetId === p.id ? 'air-tertiary-accent' : 'air-tertiary-no-accent'"
          :aria-pressed="draft.presetId === p.id"
          :title="p.name"
          :disabled="blocked || !!mode"
          @click="choose(p)"
        >
          <span class="truncate text-sm" :class="draft.presetId === p.id ? 'font-medium text-(--ui-color-accent-main-primary)' : 'font-normal text-description'">{{ p.name }}</span>
        </B24Button>
        <span v-if="p.pinned && !managing" class="inline-flex shrink-0 text-muted" role="img" aria-label="Закреплён" title="Закреплён">
          <B24Icon :name="builtInIcons.pin" class="size-4" aria-hidden="true" />
        </span>
        <span v-if="p.isDefault && (!managing || p.scope.kind !== 'personal')" class="inline-flex shrink-0 text-muted" role="img" aria-label="По умолчанию" title="По умолчанию">
          <B24Icon :name="icons.check" class="size-4" aria-hidden="true" />
        </span>
        <B24Button
          v-if="managing && canEdit(p) && p.scope.kind !== 'personal'"
          size="sm"
          color="air-tertiary-no-accent"
          :icon="icons.edit"
          :aria-label="'Изменить ' + p.name"
          :disabled="blocked || !!mode"
          @click="choose(p)"
        />
        <div v-if="managing && p.scope.kind === 'personal'" class="ms-auto flex shrink-0 items-center">
          <B24Button
            size="xs"
            :color="p.pinned ? 'air-tertiary-accent' : 'air-tertiary-no-accent'"
            :icon="builtInIcons.pin"
            :aria-pressed="!!p.pinned"
            :aria-label="(p.pinned ? 'Открепить ' : 'Закрепить ') + p.name"
            :title="p.pinned ? 'Открепить' : 'Закрепить'"
            :disabled="blocked || !!mode || !p.permissions.edit"
            @click="save({ ...p, pinned: !p.pinned })"
          />
          <B24Button
            size="xs"
            color="air-tertiary-no-accent"
            :icon="icons.edit"
            :title="editPreset ? 'Изменить фильтр' : 'Изменить название фильтра'"
            :aria-label="(editPreset ? 'Изменить ' : 'Переименовать ') + p.name"
            :disabled="blocked || !!mode || !p.permissions.edit"
            @click="editPreset ? choose(p) : begin('rename', p)"
          />
          <B24Button
            size="xs"
            color="air-tertiary-no-accent"
            :icon="icons.close"
            title="Удалить фильтр"
            :aria-label="'Удалить ' + p.name"
            :disabled="blocked || !!mode || !p.permissions.delete"
            @click="begin('delete', p)"
          />
          <B24DropdownMenu v-if="!editPreset" :items="actions(p, index)">
            <B24Button size="xs" color="air-tertiary" :icon="icons.MoreMIcon" :aria-label="'Настроить ' + p.name" :disabled="blocked || !!mode" />
          </B24DropdownMenu>
        </div>
      </div>
    </div>
    <div v-if="editing" class="flex grow flex-col gap-2" @keydown.esc.stop.prevent="close">
      <B24Input
        v-model="name"
        autofocus
        aria-label="Название фильтра"
        placeholder="Название фильтра"
        :disabled="loading || disabled"
        @keydown.enter.stop.prevent="submit"
      />
      <div class="mt-auto flex flex-wrap gap-1 pt-2">
        <B24Button size="sm" label="Сохранить" color="air-primary" :disabled="blocked || !name.trim()" @click="submit" />
        <B24Button size="sm" label="Отменить" color="air-tertiary" :disabled="loading" @click="close" />
      </div>
    </div>
    <div v-else class="mt-auto flex flex-wrap items-center gap-1 pt-2" data-slot="preset-actions">
      <B24Button
        v-if="!managing"
        size="sm"
        color="air-tertiary-no-accent"
        :icon="builtInIcons.plusOutline"
        :label="draft.presetId ? 'Сохранить копию' : 'Сохранить фильтр'"
        class="min-w-0 max-w-full"
        :disabled="blocked"
        @click="begin('copy')"
      />
      <B24Button
        v-else
        size="sm"
        label="Вернуть по умолчанию"
        :icon="builtInIcons.undo"
        color="air-tertiary-no-accent"
        class="min-w-0 max-w-full"
        :disabled="blocked || !personal.length || personal.some(p => !p.permissions.edit)"
        @click="begin('restore')"
      />
      <B24Button
        v-if="personal.length || managing || scoped.some(canEdit)"
        size="sm"
        color="air-tertiary-no-accent"
        :icon="builtInIcons.settings"
        class="ms-auto shrink-0"
        aria-label="Настроить фильтр"
        title="Настроить фильтр"
        :aria-pressed="managing"
        :disabled="blocked"
        @click="managing = !managing"
      />
      <B24Button
        v-if="!managing && current?.permissions.edit"
        size="sm"
        label="Обновить фильтр"
        color="air-tertiary-accent"
        :disabled="blocked"
        @click="save({ ...current, ...snapshot() })"
      />
    </div>
    <B24Modal
      :open="mode === 'delete' || mode === 'restore'"
      :title="target ? 'Удалить фильтр «' + target.name + '»?' : 'Вернуть исходный порядок?'"
      :description="error || (target ? 'Восстановить фильтр будет нельзя.' : 'Фильтры будут отсортированы по названию. Закрепление и выбор по умолчанию будут сняты.')"
      :confirm="{ label: target ? 'Удалить' : 'Восстановить', cancel: 'Отмена', warning: !!target, loading, disabled: blocked }"
      @update:open="value => !value && close()"
      @confirm="confirm"
    />
  </section>
</template>
