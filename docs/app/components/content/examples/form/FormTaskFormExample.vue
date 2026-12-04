<script setup lang="ts">
import type { EditorToolbarItem, IconProp } from '@bxshefby/b24ui-nuxt'
import { CalendarDate } from '@internationalized/date'

const title = ref('Разработать интерфейс новой формы задачи')
const description = ref('')
const deadline = shallowRef<CalendarDate | undefined>(new CalendarDate(2026, 6, 30))
const deadlineInput = useTemplateRef('deadlineInput')

const toolbarItems: EditorToolbarItem[][] = [[
  { kind: 'mention', icon: 'i-bx24-outline-mention', tooltip: { text: 'Упоминание' } },
  { kind: 'bulletList', icon: 'i-bx24-outline-bulleted-list', tooltip: { text: 'Маркированный список' } },
  { kind: 'orderedList', icon: 'i-bx24-outline-numbered-list', tooltip: { text: 'Нумерованный список' } }
]]

const actionButtons: { label: string, icon: IconProp, active?: boolean }[] = [
  { label: 'Результаты', icon: 'i-bx24-outline-circle-check', active: true },
  { label: 'Файлы', icon: 'i-bx24-main-file-upload', active: true },
  { label: 'Чек-листы', icon: 'i-bx24-outline-task-list' },
  { label: 'Проект', icon: 'i-bx24-outline-folder-plus' },
  { label: 'Соисполнители', icon: 'i-bx24-common-b24-user-group' },
  { label: 'Наблюдатели', icon: 'i-bx24-outline-notification' },
  { label: 'Поток', icon: 'i-bx24-outline-business-process-stages' },
  { label: 'Теги', icon: 'i-bx24-outline-pin', active: true },
  { label: 'Напоминания', icon: 'i-bx24-main-bell' },
  { label: 'Элементы CRM', icon: 'i-bx24-crm-item' },
  { label: 'Родительская задача', icon: 'i-bx24-outline-arrow-top-l' },
  { label: 'Подзадачи', icon: 'i-bx24-outline-arrow-down-l' },
  { label: 'Связанные задачи', icon: 'i-bx24-outline-link' },
  { label: 'Gantt', icon: 'i-bx24-outline-layers' },
  { label: 'Планирование по шкале времени', icon: 'i-bx24-outline-calendar' },
  { label: 'Учёт времени', icon: 'i-bx24-outline-clock' },
  { label: 'Пользовательские поля', icon: 'i-bx24-outline-settings' }
]
</script>

<template>
  <div class="flex flex-col gap-4 p-4 w-full">
    <B24Input
      v-model="title"
      placeholder="Название задачи"
      size="xl"
      no-border
      :b24ui="{ base: 'font-(--ui-font-weight-semi-bold)' }"
    />

    <B24Card :b24ui="{ body: 'p-0' }">
      <B24Editor
        v-slot="{ editor }"
        v-model="description"
        content-type="markdown"
        placeholder="Добавьте описание задачи..."
        :b24ui="{ base: 'min-h-48 px-4 py-3' }"
      >
        <div class="flex items-center gap-1 px-2 py-1.5 border-b border-(--ui-color-divider-default)">
          <B24Button icon="i-bx24-main-file-upload" color="air-tertiary" variant="ghost" size="sm" aria-label="Прикрепить файл" />
          <B24EditorToolbar :editor="editor" :items="toolbarItems" />
          <div class="ms-auto">
            <B24Button icon="i-bx24-outline-go-to-l" color="air-tertiary" variant="ghost" size="sm" aria-label="Развернуть редактор" />
          </div>
        </div>
      </B24Editor>
    </B24Card>

    <B24Card :b24ui="{ body: 'p-0' }">
      <div class="divide-y divide-(--ui-color-divider-default)">
        <div class="flex items-center gap-3 px-5 py-3">
          <span class="text-description text-sm w-28 shrink-0">Постановщик</span>
          <div class="flex items-center gap-2 min-w-0">
            <B24Avatar icon="i-bx24-main-person" color="air-secondary-accent-2" size="xs" />
            <span class="text-sm truncate">Джейн Купер</span>
          </div>
        </div>
        <div class="flex items-center gap-3 px-5 py-3">
          <span class="text-description text-sm w-28 shrink-0">Исполнитель</span>
          <div class="flex items-center gap-2 min-w-0">
            <B24Avatar icon="i-bx24-main-person" color="air-secondary-alert" size="xs" />
            <span class="text-sm truncate">Не назначен</span>
          </div>
        </div>
        <div class="flex items-center gap-3 px-5 py-3">
          <span class="text-description text-sm w-28 shrink-0">Крайний срок</span>
          <B24InputDate ref="deadlineInput" v-model="deadline" size="sm" no-border class="flex-1">
            <template #trailing>
              <B24Popover :reference="deadlineInput?.inputsRef[3]?.$el">
                <B24Button
                  color="air-tertiary-no-accent"
                  size="sm"
                  icon="i-bx24-outline-calendar"
                  aria-label="Выберите дату"
                  class="px-0"
                />
                <template #content>
                  <B24Calendar v-model="deadline" class="p-2" />
                </template>
              </B24Popover>
            </template>
          </B24InputDate>
        </div>
      </div>
    </B24Card>

    <B24Card>
      <template #header>
        <div class="flex items-center justify-between">
          <span class="text-sm font-(--ui-font-weight-medium)">Наблюдатели</span>
          <B24Button icon="i-bx24-outline-plus-l" color="air-tertiary" variant="ghost" size="xs" aria-label="Добавить наблюдателя" />
        </div>
      </template>
      <div class="flex flex-wrap gap-2">
        <B24Avatar icon="i-bx24-main-person" color="air-secondary-accent-2" size="xs" />
        <B24Avatar icon="i-bx24-main-person" color="air-secondary-alert" size="xs" />
        <B24Avatar icon="i-bx24-main-person" color="air-secondary" size="xs" />
      </div>
    </B24Card>

    <div class="flex flex-wrap gap-2">
      <B24Button
        v-for="btn in actionButtons"
        :key="btn.label"
        :icon="btn.icon"
        :label="btn.label"
        :color="btn.active ? 'air-secondary-accent-2' : 'air-secondary-no-accent'"
        :aria-pressed="btn.active ? 'true' : 'false'"
        size="sm"
      />
    </div>

    <div class="flex gap-2 justify-end">
      <B24Button label="Сохранить" color="air-primary" />
      <B24Button label="Отмена" color="air-tertiary" />
    </div>
  </div>
</template>
