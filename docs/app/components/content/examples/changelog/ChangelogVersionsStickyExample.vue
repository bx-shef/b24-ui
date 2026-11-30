<script setup lang="ts">
const authors = [{
  name: 'Команда Bitrix24 UI',
  avatar: {
    src: '/b24ui/avatar/b24-logo.jpg',
    alt: 'Bitrix24 UI',
    loading: 'lazy' as const
  },
  to: 'https://github.com/bx-shef/b24-ui',
  target: '_blank'
}]

const versions = [{
  title: 'Bitrix24 UI 2.18',
  description: 'Дерево, форма входа и блок призыва к действию — новые компоненты для страниц и приложений.',
  date: '2026-11-30T00:00:00.000Z',
  image: '/b24ui/assets/demo/b24rich_new.png',
  badge: 'v2.18.0',
  to: 'https://github.com/bx-shef/b24-ui/releases',
  target: '_blank',
  authors
}, {
  title: 'Bitrix24 UI 2.17',
  description: 'Оценка звёздами и выбор месяца и года в календаре.',
  date: '2026-11-20T00:00:00.000Z',
  image: '/b24ui/assets/demo/communications-main.png.webp',
  badge: 'v2.17.0',
  to: 'https://github.com/bx-shef/b24-ui/releases',
  target: '_blank',
  authors
}, {
  title: 'Bitrix24 UI 2.16',
  description: 'Иконки из словаря и первый экран страницы.',
  date: '2026-11-10T00:00:00.000Z',
  image: '/b24ui/assets/demo/hr_automation-main.png.webp',
  badge: 'v2.16.0',
  to: 'https://github.com/bx-shef/b24-ui/releases',
  target: '_blank',
  authors
}]
</script>

<template>
  <B24ChangelogVersions :indicator="false">
    <B24ChangelogVersion
      v-for="version in versions"
      :key="version.title"
      v-bind="version"
      :badge="undefined"
      class="flex items-start"
      :b24ui="{
        container: 'max-w-lg me-0',
        indicator: 'sticky top-(--b24ui-header-height) pt-4 -mt-4 flex flex-col items-end'
      }"
    >
      <template #indicator>
        <B24Badge :label="version.badge" color="air-secondary" />

        <span class="text-(length:--ui-font-size-md) text-(--ui-color-design-plain-na-content-secondary)">{{ new Date(version.date).toLocaleDateString('ru-RU', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }) }}</span>
      </template>
    </B24ChangelogVersion>
  </B24ChangelogVersions>
</template>
