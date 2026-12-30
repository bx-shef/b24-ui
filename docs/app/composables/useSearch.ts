import { type ShowcaseEntry, showcaseListed } from '../../shared/showcase'
import type { ContentSearchLink } from '@bxshefby/b24ui-nuxt'

export function useSearch() {
  const route = useRoute()
  const showcase = showcaseListed ? useRuntimeConfig().public.showcase as ShowcaseEntry[] : []
  const { frameworks } = useFrameworks()
  const { track } = useAnalytics()
  const { enabled: chatEnabled, open: chatOpen, ask } = useChat()

  const searchTerm = ref('')

  function onSelect() {
    track('AI Chat Opened', { source: 'search', hasSearchTerm: !!searchTerm.value })

    if (searchTerm.value) {
      ask(searchTerm.value)
    } else {
      chatOpen.value = true
    }
  }

  const links = computed(() => [
    chatEnabled.value && {
      label: 'Спросить AI',
      icon: 'i-bx24-outline-ai-stars',
      kbds: ['meta', 'i'],
      b24ui: {
        itemLeadingIcon: 'text-primary group-data-highlighted:not-group-data-disabled:text-primary-copilot'
      },
      onSelect
    },
    {
      label: 'Начало работы',
      description: 'Как начать работу с Bitrix24 UI.',
      icon: 'i-bx24-outline-play-l',
      to: '/docs/getting-started/',
      active: route.path.startsWith('/docs/getting-started')
    },
    {
      label: 'Компоненты',
      description: 'Компоненты, доступные в Bitrix24 UI.',
      icon: 'i-bx24-outline-developer-resources',
      to: '/docs/components/',
      active: route.path.startsWith('/docs/components')
    },
    {
      label: 'Композаблы',
      description: 'Как использовать композаблы Bitrix24 UI.',
      icon: 'i-bx24-editor-viewmode-code',
      to: '/docs/composables/define-shortcuts/',
      active: route.path.startsWith('/docs/composables')
    },
    {
      label: 'Типографика',
      description: 'Возможности типографики Bitrix24 UI и их настройка.',
      icon: 'i-bx24-editor-formatting',
      to: '/docs/typography/',
      active: route.path.startsWith('/docs/typography')
    },
    {
      label: 'Шаблоны',
      icon: 'i-bx24-outline-form',
      description: 'Официальные шаблоны на Bitrix24 UI.',
      to: '/templates/'
    },
    ...(showcase.length
      ? [{
          label: 'Решения',
          description: 'Работающие проекты на Б24 UI',
          to: '/showcase/'
        }]
      : []),
    ...showcase.map(item => ({
      label: item.name,
      description: item.summary,
      to: `/showcase/${item.id}/`
    })),
    {
      label: 'GitHub',
      description: 'Репозиторий Bitrix24 UI: следите за разработкой на GitHub.',
      icon: 'i-bx24-social-github',
      to: 'https://github.com/bx-shef/b24-ui',
      target: '_blank'
    }
  ].filter(link => !!link) as ContentSearchLink[])

  const groups = computed(() => [
    {
      id: 'framework',
      label: 'Фреймворк',
      items: frameworks.value
    }
  ])

  return {
    links,
    groups,
    searchTerm
  }
}
