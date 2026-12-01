<script setup lang="ts">
const versions = [{
  title: 'v2.18.0',
  description: 'Tree, AuthForm and PageCTA — new components for pages and apps on the Bitrix24 air design system.',
  date: '2026-11-30',
  image: '/bg/edge-dark-v1.jpg',
  badge: 'Release'
}, {
  title: 'v2.17.0',
  description: 'InputRating and a month and year picker in Calendar.',
  date: '2026-11-20',
  image: '/bg/edge-dark-v2.jpg',
  badge: 'Release'
}]

const authors = [{
  name: 'Employee',
  description: 'Maintainer',
  avatar: { src: '/avatar/employee.png' },
  to: 'https://github.com/bx-shef',
  target: '_blank'
}]
</script>

<template>
  <PlaygroundPage>
    <B24ChangelogVersions class="w-full max-w-4xl">
      <B24ChangelogVersion
        v-for="version in versions"
        :key="version.title"
        v-bind="version"
        to="https://github.com/bx-shef/b24-ui/releases"
        target="_blank"
        :authors="authors"
        :b24ui="{ container: 'max-w-lg' }"
      />
    </B24ChangelogVersions>
  </PlaygroundPage>
</template>
