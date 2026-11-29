<script setup lang="ts">
import type { DropdownMenuItem, NavigationMenuItem } from '@bxshefby/b24ui-nuxt'

const open = ref(true)

// Тема примера локальная: общий выбор посетителя (colorMode.preference, localStorage сайта) не пишем.
// На странице примера её ведёт страница (exampleThemeKey), в документации — класс на <html> без хранилища.
const appConfig = useAppConfig()
const pageTheme = inject(exampleThemeKey, null)
const currentTheme = ref<'light' | 'dark'>('light')
onMounted(() => {
  currentTheme.value = document.documentElement.classList.contains('dark') ? 'dark' : 'light'
})
function setTheme(mode: 'light' | 'dark') {
  currentTheme.value = mode
  const cls = mode === 'light' ? (appConfig.colorModeTypeLight as string) : 'dark'
  if (pageTheme) {
    pageTheme.value = cls
    return
  }
  const root = document.documentElement
  root.classList.remove('light', 'edge-light', 'dark', 'edge-dark')
  root.classList.add(cls)
}

const teams = ref([
  {
    label: 'Имя ассистента',
    avatar: {
      src: '/b24ui/avatar/assistant.png',
      alt: 'assistant',
      loading: 'lazy' as const
    }
  },
  {
    label: 'Bitrix24',
    avatar: {
      src: 'https://github.com/bitrix24.png',
      alt: 'bitrix24',
      loading: 'lazy' as const
    }
  },
  {
    label: 'Имя сотрудника',
    avatar: {
      src: '/b24ui/avatar/employee.png',
      alt: 'employee',
      loading: 'lazy' as const
    }
  }
])
const selectedTeam = ref(teams.value[0])
const selectedTeamFormatted = computed(() => {
  return open.value
    ? selectedTeam.value
    : {
        avatar: selectedTeam.value!.avatar
      }
})

const teamsItems = computed<DropdownMenuItem[][]>(() => {
  return [
    teams.value.map((team, index) => ({
      ...team,
      kbds: ['meta', String(index + 1)],
      onSelect() {
        selectedTeam.value = team
      }
    })),
    [
      { label: 'Создать команду', icon: 'i-bx24-outline-circle-plus' }
    ]
  ]
})

function getItems(state: 'collapsed' | 'expanded') {
  return [
    {
      label: 'Входящие',
      icon: 'i-bx24-outline-mail',
      badge: '4'
    },
    {
      label: 'Задачи',
      icon: 'i-bx24-outline-collab'
    },
    {
      label: 'Действия',
      icon: 'i-bx24-main-pulse-circle'
    },
    {
      label: 'Настройки',
      icon: 'i-bx24-main-settings',
      defaultOpen: true,
      children: state === 'expanded'
        ? [
            {
              label: 'Общие',
              icon: 'i-bx24-outline-home'
            },
            {
              label: 'Команда',
              icon: 'i-bx24-outline-three-persons'
            },
            {
              label: 'Оплата',
              icon: 'i-bx24-outline-payment'
            }
          ]
        : []
    }
  ] satisfies NavigationMenuItem[]
}

const user = ref({
  name: 'Bitrix24',
  avatar: {
    src: 'https://github.com/bitrix24.png',
    alt: 'bitrix24'
  }
})

const userItems = computed<DropdownMenuItem[][]>(() => (
  [
    [
      {
        label: 'Профиль',
        icon: 'i-bx24-common-b24-user'
      },
      {
        label: 'Оплата',
        icon: 'i-bx24-outline-payment'
      },
      {
        label: 'Настройки',
        icon: 'i-bx24-main-settings',
        to: '/templates/'
      }
    ],
    [
      {
        label: 'Внешний вид',
        icon: 'i-bx24-outline-contrast',
        children: [
          {
            label: 'Светлая',
            icon: 'i-bx24-outline-sun',
            type: 'checkbox',
            checked: currentTheme.value === 'light',
            onUpdateChecked(checked: boolean) {
              if (checked) {
                setTheme('light')
              }
            },
            onSelect(e: Event) {
              e.preventDefault()
            }
          },
          {
            label: 'Тёмная',
            icon: 'i-bx24-outline-moon',
            type: 'checkbox',
            checked: currentTheme.value === 'dark',
            onUpdateChecked(checked: boolean) {
              if (checked) {
                setTheme('dark')
              }
            },
            onSelect(e: Event) {
              e.preventDefault()
            }
          }
        ]
      }
    ],
    [
      {
        label: 'GitHub',
        icon: 'i-bx24-social-github',
        to: 'https://github.com/bx-shef/b24-ui',
        target: '_blank'
      },
      {
        label: 'Выйти',
        icon: 'i-bx24-outline-log-out'
      }
    ]
  ]
))

defineShortcuts(extractShortcuts(teamsItems.value))
</script>

<template>
  <div class="flex flex-1">
    <B24Sidebar
      v-model:open="open"
      collapsible="icon"
      rail
      :b24ui="{
        container: 'h-full',
        inner: 'bg-elevated/25 divide-transparent',
        body: 'py-0'
      }"
    >
      <template #header>
        <B24DropdownMenu
          :items="teamsItems"
          :content="{ align: 'start', collisionPadding: 12 }"
          :b24ui="{ content: 'w-[270px]', viewport: 'w-[270px] max-h-[62vh]' }"
        >
          <B24Button
            v-bind="selectedTeamFormatted"
            :use-dropdown="open"
            color="air-tertiary"
            class="w-full data-[state=open]:bg-(--ui-btn-background-hover) overflow-hidden"
            :b24ui="{ trailingIcon: 'text-dimmed ms-auto', label: 'flex-1' }"
          />
        </B24DropdownMenu>
      </template>

      <template #default="{ state }">
        <B24NavigationMenu
          :key="state"
          :items="getItems(state)"
          orientation="vertical"
          :b24ui="{ link: 'p-1.5 overflow-hidden' }"
        />
      </template>

      <template #footer>
        <B24DropdownMenu
          :items="userItems"
          :content="{ align: 'start', side: 'top', sideOffset: 4, collisionPadding: 12 }"
          :b24ui="{ content: 'w-[200px]', viewport: 'w-[200px] max-h-[62vh]' }"
        >
          <B24Button
            v-bind="user"
            :label="open ? user?.name : undefined"
            :use-dropdown="open"
            color="air-tertiary"
            class="w-full data-[state=open]:bg-(--ui-btn-background-hover) overflow-hidden"
            :b24ui="{ trailingIcon: 'text-dimmed ms-auto', label: 'flex-1' }"
          />
        </B24DropdownMenu>
      </template>
    </B24Sidebar>

    <div class="flex-1 flex flex-col">
      <div class="h-(--b24ui-header-height) shrink-0 flex items-center px-4 border-b border-default">
        <B24Button
          icon="i-bx24-outline-close-chat"
          aria-label="Переключить боковое меню"
          size="md"
          color="air-tertiary"
          @click="open = !open"
        />
      </div>

      <div class="flex-1 p-4">
        <Placeholder class="size-full" />
      </div>
    </div>
  </div>
</template>
