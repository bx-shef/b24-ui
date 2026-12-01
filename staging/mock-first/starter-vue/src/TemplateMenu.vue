<template>
  <B24DropdownMenu
    :modal="false"
    :items="[
      {
        label: 'Starter',
        to: 'https://starter.templates.bx-shef.by/'
      },
      {
        label: 'Dashboard',
        to: 'https://dashboard.templates.bx-shef.by/'
      },
      {
        label: 'Starter · Vue',
        to: 'https://starter-vue.templates.bx-shef.by/',
        checked: true,
        type: 'checkbox'
      },
      {
        label: 'Dashboard · Vue',
        to: 'https://dashboard-vue.templates.bx-shef.by/'
      },
      {
        label: 'Docs',
        to: 'https://docs.templates.bx-shef.by/'
      },
      {
        label: 'Landing',
        to: 'https://landing.templates.bx-shef.by/'
      },
      {
        label: 'Акция на монтаж', to: 'https://landing.templates.bx-shef.by/offers'
      },
      {
        label: 'SaaS',
        to: 'https://saas.templates.bx-shef.by/'
      },
      {
        label: 'Chat',
        to: 'https://chat.templates.bx-shef.by/'
      },
      {
        label: 'Chat · Vue',
        to: 'https://chat-vue.templates.bx-shef.by/'
      },
      {
        label: 'Calendar',
        to: 'https://calendar.templates.bx-shef.by/'
      },
      {
        label: 'Editor',
        to: 'https://editor.templates.bx-shef.by/'
      },
      {
        type: 'separator'
      },
      {
        label: 'B24 UI',
        to: 'https://b24-ui.bx-shef.by/',
        target: '_blank'
      },
      {
        label: 'B24 JsSdk',
        to: 'https://b24-js-sdk.bx-shef.by/',
        target: '_blank'
      },
      {
        label: 'B24 Icons',
        to: 'https://b24-icons.bx-shef.by/',
        target: '_blank'
      }
    ]"
    :content="{ align: 'start', side: 'bottom', sideOffset: 4 }"
    :b24ui="{ content: 'w-[200px]', viewport: 'w-[200px]' }"
  >
    <B24Button
      label="Шаблоны"
      use-dropdown
      class="truncate"
    />
  </B24DropdownMenu>
</template>
