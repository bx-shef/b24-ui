---
title: BlogPosts
description: 'Список статей блога адаптивной сеткой.'
category: page
keywords:
  - блог
  - статьи
  - лента новостей
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/BlogPosts.vue
  - label: Nuxt UI
    iconName: NuxtIcon
    to: https://ui.nuxt.com/docs/components/blog-posts
---

## Использование {#usage}

Компонент BlogPosts раскладывает статьи [BlogPost](/docs/components/blog-post/) сеткой — из слота по умолчанию или из пропса `posts`.

```vue {2,8}
<template>
  <B24BlogPosts>
    <B24BlogPost
      v-for="(post, index) in posts"
      :key="index"
      v-bind="post"
    />
  </B24BlogPosts>
</template>
```

### Статьи {#posts}

Пропс `posts` — массив объектов с пропсами [BlogPost](/docs/components/blog-post/#props).

::component-code
---
collapse: true
ignore:
  - posts
external:
  - posts
externalTypes:
  - BlogPostProps[]
props:
  posts:
    - title: 'Новый интерфейс Air'
      description: 'Навигация, поиск и единый вид для задач, CRM и чатов.'
      image: /b24ui/assets/demo/b24rich_new.png
      date: 2026-11-25
    - title: 'Коммуникации в одном окне'
      description: 'Чаты, звонки и видеовстречи рядом с задачами.'
      image: /b24ui/assets/demo/communications-main.png.webp
      date: 2026-11-04
    - title: 'Автоматизация HR'
      description: 'Заявки, графики отпусков и документы сотрудников.'
      image: /b24ui/assets/demo/hr_automation-main.png.webp
      date: 2026-08-22
---
::

### Ориентация {#orientation}

Пропс `orientation` выводит статьи списком друг под другом (`vertical`). По умолчанию — `horizontal`, сеткой.

::component-code
---
collapse: true
ignore:
  - posts
external:
  - posts
externalTypes:
  - BlogPostProps[]
props:
  orientation: vertical
  posts:
    - title: 'Новый интерфейс Air'
      description: 'Навигация, поиск и единый вид для задач, CRM и чатов.'
      image: /b24ui/assets/demo/b24rich_new.png
      date: 2026-11-25
    - title: 'Коммуникации в одном окне'
      description: 'Чаты, звонки и видеовстречи рядом с задачами.'
      image: /b24ui/assets/demo/communications-main.png.webp
      date: 2026-11-04
    - title: 'Автоматизация HR'
      description: 'Заявки, графики отпусков и документы сотрудников.'
      image: /b24ui/assets/demo/hr_automation-main.png.webp
      date: 2026-08-22
---
::

::tip
Со статьями из пропса `posts` ориентация самих статей обратная: у сетки (`horizontal`) статьи вертикальные, у списка (`vertical`) — горизонтальные.
::

## Примеры {#examples}

::note
Пример берёт статьи из [Nuxt Content](https://content.nuxt.com), но подойдёт любой источник данных.
::

### Страница блога {#within-a-page}

```vue [pages/blog/index.vue]{11-18}
<script setup lang="ts">
const { data: posts } = await useAsyncData('posts', () => queryCollection('posts').all())
</script>

<template>
  <B24Page>
    <B24PageHero title="Блог" />

    <B24PageBody>
      <B24Container>
        <B24BlogPosts>
          <B24BlogPost
            v-for="(post, index) in posts"
            :key="index"
            v-bind="post"
            :to="post.path"
          />
        </B24BlogPosts>
      </B24Container>
    </B24PageBody>
  </B24Page>
</template>
```

::tip
Пропс `to` здесь задан отдельно: у записей `@nuxt/content` адрес лежит в поле `path`.
::

## API

### Пропсы {#props}

:component-props

### Слоты {#slots}

:component-slots

## Тема {#theme}

:component-theme
