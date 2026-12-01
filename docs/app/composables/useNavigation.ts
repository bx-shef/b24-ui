import type { ContentNavigationItem } from '@nuxt/content'
import type { ContentNavigationLink } from '@bxshefby/b24ui-nuxt'
import { findPageChildren, findPageBreadcrumb } from '@nuxt/content/utils'
import { mapContentNavigation } from '@bxshefby/b24ui-nuxt/utils/content'
import { withTrailingSlash } from 'ufo' // withoutTrailingSlash

const categories = {
  'components': [
    {
      id: 'layout',
      title: 'Раскладка',
      icon: 'i-bx24-outline-layers'
    },
    {
      id: 'element',
      title: 'Элементы',
      icon: 'i-bx24-crm-item'
    },
    {
      id: 'form',
      title: 'Формы',
      icon: 'i-bx24-crm-form'
    },
    {
      id: 'data',
      title: 'Данные',
      icon: 'i-bx24-outline-bulleted-list'
    },
    {
      id: 'navigation',
      title: 'Навигация',
      icon: 'i-bx24-outline-link'
    },
    {
      id: 'overlay',
      title: 'Оверлеи',
      icon: 'i-bx24-outline-open-chat'
    },
    {
      id: 'page',
      title: 'Страница',
      icon: 'i-bx24-button-page-black'
    },
    {
      id: 'dashboard',
      title: 'Дашборд',
      icon: 'i-bx24-common-service-code'
    },
    {
      id: 'chat',
      title: 'AI-чат',
      icon: 'i-bx24-outline-ai-stars'
    },
    {
      id: 'editor',
      title: 'Редактор',
      icon: 'i-bx24-main-edit-pencil'
    },
    {
      id: 'content',
      title: 'Контент',
      framework: 'nuxt',
      icon: 'i-bx24-outline-task-list'
    },
    {
      id: 'color-mode',
      title: 'Цветовая схема',
      icon: 'i-bx24-actions-brush'
    },
    {
      id: 'i18n',
      title: 'i18n',
      icon: 'i-bx24-main-earth-language'
    }
  ],
  'typography': [
    {
      id: 'components',
      title: 'Компоненты',
      icon: 'i-bx24-outline-a-letter'
    }
  ],
  'getting-started': [
    {
      id: 'theme',
      title: 'Тема',
      icon: undefined
    },
    {
      id: 'integrations',
      title: 'Интеграции',
      icon: undefined
    },
    {
      id: 'aiTools',
      title: 'AI-инструменты',
      icon: undefined
    }
  ]
}

function groupChildrenByCategory(items: ContentNavigationItem[], slug: string): ContentNavigationItem[] {
  if (!items.length) {
    return []
  }

  const groups: ContentNavigationItem[] = []

  const categorized: Record<string, ContentNavigationItem[]> = {}
  const uncategorized: ContentNavigationItem[] = []

  // Remove icons while grouping
  for (const item of items) {
    item.path = withTrailingSlash(item.path)
    if (item.category) {
      categorized[item.category as string] = categorized[item.category as string] || []
      categorized[item.category as string]?.push(item)
    } else {
      uncategorized.push(item)
    }
  }

  if (uncategorized.length) {
    const withChildren = uncategorized.filter(item => item.children?.length)
      ?.map(item => ({ ...item, children: item.children?.map(child => ({ ...child, path: withTrailingSlash(child.path), icon: undefined })) }))
    const withoutChildren = uncategorized.filter(item => !item.children?.length)

    if (withoutChildren.length) {
      groups.push({
        title: 'Обзор',
        type: 'trigger' as const,
        /** @memo this path */
        path: `/docs/${slug}/`,
        children: withoutChildren?.map(item => ({ ...item, icon: undefined }))
      })
    }

    groups.push(...withChildren)
  }

  for (const category of categories[slug as keyof typeof categories] || []) {
    if (categorized[category.id]?.length) {
      groups.push({
        title: category.title,
        type: 'trigger' as const,
        icon: category?.icon,
        /**
         * @memo this path
         */
        path: `/docs/${slug}/`,
        class: 'framework' in category ? [`${category.framework}-only`] : undefined,
        children: categorized[category.id]
      })
    }
  }

  return groups
}

function resolveNavigationIcon(item: ContentNavigationItem) {
  return item
  // let icon = item.icon
  // if (item.path.startsWith('/docs/components')) {
  //   icon = 'i-lucide-square-code'
  // }
  // if (item.path.startsWith('/docs/composables')) {
  //   icon = 'i-lucide-square-function'
  // }
  // if (item.path.startsWith('/docs/typography')) {
  //   icon = 'i-lucide-square-pilcrow'
  // }

  // return {
  //   ...item,
  //   icon
  // }
}

function filterChildrenByFramework(item: ContentNavigationItem, framework: string): ContentNavigationItem {
  const filteredChildren = item.children?.filter((child) => {
    if (child.path.startsWith('/docs/components')) {
      return true
    }

    if (child.framework && child.framework !== framework) {
      return false
    }
    return true
  })?.map(child => filterChildrenByFramework(resolveNavigationIcon(child), framework))

  return {
    ...item,
    children: filteredChildren?.length ? filteredChildren : undefined
  }
}

function processNavigationItem(item: ContentNavigationItem, parent?: ContentNavigationItem): ContentNavigationItem | ContentNavigationItem[] {
  if (item.shadow) {
    return item.children?.flatMap(child => processNavigationItem(child, item)) || []
  }

  return {
    ...item,
    title: parent?.title ? parent.title : item.title,
    badge: parent?.badge || item.badge,
    class: [item.framework && `${item.framework}-only`].filter(Boolean),
    // @memo Visibility control
    b24ui: {
      childItem: [item.framework && `${item.framework}-only`].filter(Boolean).join(' ')
    },
    children: item.children?.length ? item.children?.flatMap(child => processNavigationItem(child)) : undefined
  }
}

/**
 * Пункт `@nuxt/content` -> пункт `B24ContentNavigation`.
 * - бейдж из frontmatter (строка) — заливкой, как был в прежнем меню;
 * - группа «только для Nuxt/Vue» прячется целиком (`li`), а не только заголовок;
 * - у страницы `exact`: активная ссылка получает `aria-current="page"`, как в прежнем меню.
 */
function toContentNavigationLink(item: ContentNavigationItem): ContentNavigationLink {
  const { class: cls, badge, children, ...rest } = item as ContentNavigationItem & { class?: string[] }
  const frameworkClass = cls?.length ? cls.join(' ') : undefined

  return {
    ...rest,
    path: withTrailingSlash(item.path),
    badge: typeof badge === 'string' && badge ? { label: badge, color: 'air-primary-alert' } : undefined,
    b24ui: frameworkClass ? { itemWithChildren: frameworkClass, item: frameworkClass } : undefined,
    ...(children?.length ? { children: children.map(child => toContentNavigationLink(child)) } : { exact: true })
  } as ContentNavigationLink
}

export const useNavigation = (navigation: Ref<ContentNavigationItem[] | undefined>) => {
  const { framework } = useFrameworks()

  const rootNavigation = computed(() =>
    navigation.value?.[0]?.children?.map(item => processNavigationItem(item)) as ContentNavigationItem[]
  )

  const navigationByFramework = computed(() =>
    rootNavigation.value?.map(item => filterChildrenByFramework(item, framework.value)).map((item) => {
      return {
        ...item,
        path: withTrailingSlash(item.path),
        children: (item?.children || []).map((child) => {
          return { ...child, path: withTrailingSlash(child.path) }
        })
      }
    })
  )

  const navigationByCategory = computed(() => {
    const route = useRoute()

    // Typed route params are a union per route under Nuxt 4.6, and routes
    // without a catch-all have no `slug` key at all, so narrow before reading.
    const slug = ('slug' in route.params ? route.params.slug?.[0] : undefined) as string
    const children = findPageChildren(navigation?.value, `/docs/${slug}`, { indexAsChild: true })

    return groupChildrenByCategory(children, slug)
  })

  /**
   * @memo this path
   */
  function findSurround(path: string): [ContentNavigationItem | undefined, ContentNavigationItem | undefined] {
    const pathFormatted = withTrailingSlash(path)
    const flattenNavigation = navigationByCategory.value
      // @memo: while remove filterChildrenByFramework -> ?.flatMap(item => item?.children) ?? []
      ?.flatMap(item => filterChildrenByFramework(item, framework.value)?.children) ?? []

    const index = flattenNavigation.findIndex(item => item?.path === pathFormatted)

    if (index === -1) {
      return [undefined, undefined]
    }

    const surround: [ContentNavigationItem | undefined, ContentNavigationItem | undefined] = [flattenNavigation[index - 1], flattenNavigation[index + 1]]

    if (surround[0]) {
      surround[0].path = withTrailingSlash(surround[0].path)
    }
    if (surround[1]) {
      surround[1].path = withTrailingSlash(surround[1].path)
    }

    return surround
  }

  function findBreadcrumb(path: string) {
    const breadcrumb = findPageBreadcrumb(navigation?.value, path, { indexAsChild: true })

    return mapContentNavigation(breadcrumb).map(({ icon, ...link }) => link)
  }

  /**
   * Дерево левого меню для `B24ContentNavigation`: группы раздела (триггеры) и
   * страницы внутри. Пути уже со слешем в конце (`groupChildrenByCategory`),
   * как у пререндеренного сайта, — иначе `href` расходится при гидратации.
   */
  const contentNavigationByCategory = computed<ContentNavigationLink[]>(() =>
    (navigationByCategory.value ?? []).map(group => toContentNavigationLink(group))
  )

  return {
    rootNavigation,
    navigationByCategory,
    contentNavigationByCategory,
    navigationByFramework,
    findSurround,
    findBreadcrumb
  }
}
