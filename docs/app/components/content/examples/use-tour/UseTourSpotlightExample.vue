<script setup lang="ts">
import UseTourSpotlight from './UseTourSpotlight.vue'

const dashboard = useTemplateRef('dashboard')
const profile = useTemplateRef('profile')
const settings = useTemplateRef('settings')

const tour = useTour([
  {
    target: () => dashboard.value,
    title: 'Добро пожаловать',
    body: 'Поповер перепривязывается к каждой цели по мере прохождения тура.'
  },
  {
    target: () => profile.value,
    title: 'Настройте под себя',
    body: 'Содержимое и кнопки остаются за вами — дополнительные тема и локаль не нужны.',
    side: 'right' as const
  },
  {
    target: () => settings.value,
    title: 'Всё готово',
    body: 'Нажмите «Завершить», чтобы закрыть тур.'
  },
  {
    target: null,
    title: 'Шаг по центру',
    body: 'Шаг без цели затемняет всю страницу.'
  }
])
</script>

<template>
  <div class="w-full space-y-4">
    <div class="flex justify-end">
      <B24Button icon="i-bx24-outline-magic-wand" @click="tour.start()">
        Начать тур
      </B24Button>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div ref="dashboard" class="p-4 rounded-lg border border-default bg-(--ui-color-bg-content-secondary)">
        <p class="font-medium text-base text-(--ui-color-base-1)">
          Дашборд
        </p>
        <p class="text-sm text-muted">
          Обзор вашего рабочего пространства.
        </p>
      </div>
      <div ref="profile" class="p-4 rounded-lg border border-default bg-(--ui-color-bg-content-secondary)">
        <p class="font-medium text-base text-(--ui-color-base-1)">
          Профиль
        </p>
        <p class="text-sm text-muted">
          Управление аккаунтом.
        </p>
      </div>
      <div ref="settings" class="p-4 rounded-lg border border-default bg-(--ui-color-bg-content-secondary)">
        <p class="font-medium text-base text-(--ui-color-base-1)">
          Настройки
        </p>
        <p class="text-sm text-muted">
          Настройка ваших параметров.
        </p>
      </div>
    </div>

    <UseTourSpotlight :tour="tour" />

    <B24Popover
      :open="tour.open.value"
      :reference="tour.reference.value"
      :content="{ side: tour.current.value?.side, sideOffset: 16 }"
      :dismissible="false"
      :b24ui="{ content: 'z-50' }"
      arrow
    >
      <template #content>
        <div class="p-4 max-w-xs space-y-2">
          <div class="flex items-center justify-between gap-4">
            <p class="font-semibold text-base text-(--ui-color-base-1)">
              {{ tour.current.value?.title }}
            </p>
            <span class="text-xs text-muted tabular-nums">
              {{ tour.index.value + 1 }} / {{ tour.total.value }}
            </span>
          </div>
          <p class="text-sm text-muted">
            {{ tour.current.value?.body }}
          </p>
          <div class="flex items-center justify-between pt-2">
            <B24Button
              color="air-tertiary"
              size="sm"
              :disabled="!tour.hasPrev.value"
              @click="tour.prev()"
            >
              Назад
            </B24Button>
            <B24Button size="sm" @click="tour.next()">
              {{ tour.hasNext.value ? 'Далее' : 'Завершить' }}
            </B24Button>
          </div>
        </div>
      </template>
    </B24Popover>
  </div>
</template>
