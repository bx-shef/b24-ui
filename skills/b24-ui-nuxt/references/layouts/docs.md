# Раскладка документации

Сайты документации и базы знаний: навигация слева, оглавление справа, ссылки «назад / вперёд», поиск.

## Когда использовать

- Техническая документация, справка приложения
- База знаний, регламенты, инструкции для сотрудников
- Любой сайт с иерархией страниц и длинными текстами

> Нужен `@nuxt/content`: модуль ставится после `@bxshefby/b24ui-nuxt` в `modules`.

## Дерево компонентов

```
B24App
├── B24Header
├── B24Main
│   └── NuxtLayout (docs)
│       └── B24Page
│           ├── #left → B24PageAside → B24NavigationMenu (vertical)
│           └── NuxtPage
│               ├── B24PageHeader
│               ├── B24PageBody → ContentRenderer + B24ContentSurround
│               └── #right → B24ContentToc
└── B24Footer
```

## Оболочка приложения

```vue [app.vue]
<script setup lang="ts">
const { data: navigation } = await useAsyncData('navigation', () => queryCollectionNavigation('docs'))
const { data: files } = useLazyAsyncData('search', () => queryCollectionSearchSections('docs'), { server: false })

provide('navigation', navigation)
</script>

<template>
  <B24App>
    <B24Header title="Справка">
      <template #right>
        <B24ContentSearchButton />
        <B24ColorModeButton />
      </template>
    </B24Header>

    <B24Main>
      <NuxtLayout>
        <NuxtPage />
      </NuxtLayout>
    </B24Main>

    <B24Footer />

    <ClientOnly>
      <B24ContentSearch :files="files" :navigation="navigation" />
    </ClientOnly>
  </B24App>
</template>
```

## Раскладка

Дерево страниц из `queryCollectionNavigation` переводится в пункты `B24NavigationMenu`:

```vue [layouts/docs.vue]
<script setup lang="ts">
import type { ContentNavigationItem } from '@nuxt/content'
import type { NavigationMenuItem } from '@bxshefby/b24ui-nuxt'

const navigation = inject<Ref<ContentNavigationItem[]>>('navigation')

const toItems = (links: ContentNavigationItem[] = []): NavigationMenuItem[] => links.map(link => ({
  label: link.title,
  to: link.children?.length ? undefined : link.path,
  defaultOpen: true,
  children: link.children?.length ? toItems(link.children) : undefined
}))

const items = computed(() => toItems(navigation?.value))
</script>

<template>
  <B24Page>
    <template #left>
      <B24PageAside>
        <B24NavigationMenu :items="items" orientation="vertical" />
      </B24PageAside>
    </template>

    <slot />
  </B24Page>
</template>
```

Дерево можно отдать и без перевода — `B24ContentNavigation` принимает `ContentNavigationItem[]` как есть, раскрывает разделы аккордеоном и подсвечивает активную ссылку:

```vue
<B24ContentNavigation :navigation="navigation" highlight />
```

## Страница

```vue [pages/[...slug].vue]
<script setup lang="ts">
const route = useRoute()

definePageMeta({ layout: 'docs' })

const { data: page } = await useAsyncData(route.path, () => queryCollection('docs').path(route.path).first())
const { data: surround } = await useAsyncData(`${route.path}-surround`, () => queryCollectionItemSurroundings('docs', route.path))
</script>

<template>
  <B24Page v-if="page">
    <B24PageHeader :title="page.title" :description="page.description" />

    <B24PageBody>
      <ContentRenderer :value="page" />

      <B24Separator />

      <B24ContentSurround :surround="surround" />
    </B24PageBody>

    <template #right>
      <B24ContentToc :links="page.body.toc.links" />
    </template>
  </B24Page>
</template>
```

### Как устроена вложенность

Внешний `B24Page` в раскладке держит **левую** колонку, внутренний на странице — **правую**. Так и задумано.

### Частые ошибки

- Навигация не передана через `provide`/`inject` — раскладке её неоткуда взять.
- `B24ContentSearchButton` без `B24ContentSearch` в `app.vue` — кнопка открывает поиск, которого нет.

## Ключевые компоненты

- `B24Page` — сетка с колонками `#left`, `#default`, `#right`
- `B24PageAside` — липкая боковая колонка (видна с `lg`)
- `B24NavigationMenu` с `orientation="vertical"` — дерево страниц
- `B24ContentToc` — оглавление по заголовкам страницы
- `B24ContentSurround` — ссылки на предыдущую и следующую страницы
- `B24ContentSearch` / `B24ContentSearchButton` — поиск в командной палитре
- Markdown страницы оформляют prose-компоненты (`ProseCallout`, `ProseSteps`, `ProseCodeGroup` и др.)

Готовые проекты на этой раскладке — в каталоге шаблонов: MCP `b24-ui-list-templates` (подробности — `b24-ui-get-template`) или ресурс `resource://bitrix24-ui/templates`. Названия шаблонов берите оттуда, не по памяти.
