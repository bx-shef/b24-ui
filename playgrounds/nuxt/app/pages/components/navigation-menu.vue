<script setup lang="ts">
import { ref } from 'vue'
import theme from '#build/b24ui/navigation-menu'
import type { NavigationMenuItem } from '@bxshefby/b24ui-nuxt'
import Placeholder from '../../components/Placeholder.vue'

const orientations = Object.keys(theme.variants.orientation) as Array<keyof typeof theme.variants.orientation>
const collapsed = ref(false)
const tooltip = ref(false)
const popover = ref(false)
const orientation = ref(orientations[0])
const viewportAligns = ['start', 'center', 'end']
const viewportAlign = ref('center' as 'start' | 'center' | 'end')

const items = [
  [
    {
      label: 'Current Deals',
      type: 'label' as NavigationMenuItem['type'],
      active: true,
      badge: 42,
      icon: 'i-bx24-actions-connection'
    },
    {
      label: 'Sales Pipeline',
      type: 'trigger' as NavigationMenuItem['type'],
      avatar: { src: '/avatar/employee.png' },
      badge: 24,
      children: [
        {
          label: 'Lead Generation',
          description: 'Initial contact with potential clients',
          active: false
        },
        {
          label: 'Lead Qualification',
          description: 'Client potential assessment',
          active: true
        },
        {
          label: 'Negotiations',
          description: 'Deal terms discussion',
          chip: true,
          icon: 'i-bx24-main-microphone-on'
        }
      ]
    }
  ],
  [
    {
      label: 'Team Support',
      hint: '500%',
      icon: 'i-bx24-main-pulse-circle',
      disabled: true,
      chip: true,
      to: 'https://helpdesk.bitrix24.com/',
      target: '_blank'
    },
    {
      label: 'Resources',
      icon: 'i-bx24-social-github',
      to: 'https://github.com/bitrix24/b24ui',
      target: '_blank',
      b24ui: {
        linkLeadingIcon: 'size-[20px] ms-[3px] me-[3px]'
      },
      tooltip: {
        text: 'Open on GitHub',
        kbds: ['meta', 'G']
      }
    },
    {
      viewportRtl: true,
      label: 'Sales Analytics',
      hint: '500%',
      type: 'trigger' as NavigationMenuItem['type'],
      activeClass: '',
      defaultOpen: true,
      chip: false,
      badge: {
        label: '14',
        color: 'air-primary' as const,
        inverted: false
      },
      icon: 'i-bx24-main-filter-1',
      to: '/components/navigation-menu#1',
      children: [
        {
          label: 'Sales Reports',
          hint: '250%',
          badge: 1,
          icon: 'i-bx24-crm-crm-map',
          to: '/components/navigation-menu#1'
        },
        {
          label: 'Key Metrics',
          hint: '250%',
          badge: 2,
          icon: 'i-bx24-editor-settings-5',
          to: '/components/checkbox'
        },
        {
          label: 'CRM Integration',
          to: 'https://github.com/bitrix24/b24ui',
          target: '_blank'
        }
      ]
    }
  ]
] satisfies NavigationMenuItem[][]
</script>

<template>
  <PlaygroundPage :b24ui="{ root: 'overflow-visible w-full' }">
    <template #controls>
      <B24Select v-model="orientation" :items="orientations" size="xs" placeholder="Orientation" />
      <template v-if="orientation ==='vertical'">
        <B24Switch v-model="collapsed" size="xs" label="isCollapsed" />
        <B24Switch v-model="tooltip" size="xs" label="isTooltip" />
        <B24Switch v-model="popover" size="xs" label="isPopover" />
      </template>
      <B24Select v-else v-model="viewportAlign" :items="viewportAligns" size="xs" placeholder="Viewport align" />
    </template>

    <div :class="['flex gap-2 w-full py-3 px-1', { 'flex-col min-h-52': orientation === 'horizontal' }]">
      <B24NavigationMenu
        :tooltip="tooltip"
        :popover="popover"
        :collapsed="collapsed"
        :items="items"
        :orientation="orientation"
        :viewport="{ align: viewportAlign }"
        class="data-[orientation=horizontal]:h-max data-[orientation=horizontal]:min-w-120 data-[orientation=vertical]:w-[250px] data-[orientation=vertical]:data-[collapsed=true]:w-[40px]"
      />
      <Placeholder class="size-full mt-0" />
    </div>
  </PlaygroundPage>
</template>
