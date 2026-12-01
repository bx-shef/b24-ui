---
title: BlogPost
description: 'Статья блога: картинка, дата, метка, заголовок, анонс и авторы.'
category: page
keywords:
  - блог
  - статья
  - новость
  - анонс
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/BlogPost.vue
  - label: Nuxt UI
    iconName: NuxtIcon
    to: https://ui.nuxt.com/docs/components/blog-post
---

## Использование {#usage}

Компонент BlogPost выводит статью блога элементом `<article>`: картинку, дату, метку, заголовок, анонс и авторов.

::code-preview

::b24-blog-post
---
title: 'Битрикс24: новый интерфейс Air'
description: 'Рассказываем, что изменилось в интерфейсе: новая навигация, быстрый поиск и единый вид для задач, CRM и чатов.'
image: '/b24ui/assets/demo/b24rich_new.png'
date: 2026-11-25
authors:
    - name: Мария Петрова
      description: Редактор блога
      avatar:
        src: '/b24ui/avatar/employee.png'
        loading: lazy
      to: https://github.com/bx-shef
      target: _blank
to: 'https://github.com/bx-shef/b24-ui'
target: '_blank'
class: 'w-96'
---
::

::

::tip{to="/docs/components/blog-posts/"}
Несколько статей сеткой выводит компонент [BlogPosts](/docs/components/blog-posts/).
::

### Заголовок {#title}

Пропс `title` задаёт заголовок статьи.

::component-code
---
prettier: true
hide:
  - class
props:
  title: 'Битрикс24: новый интерфейс Air'
  class: 'w-96'
---
::

::tip
Заголовок по умолчанию отрисовывается как `h2`. Чтобы изменить тег, передайте в пропс `as` объект, например `:as="{ title: 'h3' }"`{lang="ts-type"}. Корневой элемент задаётся так же: `:as="{ root: 'div', title: 'h3' }"`{lang="ts-type"}.
::

### Описание {#description}

Пропс `description` задаёт анонс статьи.

::component-code
---
prettier: true
hide:
  - class
ignore:
  - title
props:
  title: 'Битрикс24: новый интерфейс Air'
  description: 'Рассказываем, что изменилось в интерфейсе: новая навигация, быстрый поиск и единый вид для задач, CRM и чатов.'
  class: 'w-96'
---
::

### Дата {#date}

Пропс `date` задаёт дату статьи: объект `Date` или строку.

::tip
Дата выводится в формате [текущего языка](/docs/getting-started/integrations/i18n/nuxt/) и в часовом поясе UTC, чтобы она совпала на сервере и в браузере.
::

::component-code
---
prettier: true
hide:
  - class
ignore:
  - title
  - description
props:
  title: 'Битрикс24: новый интерфейс Air'
  description: 'Рассказываем, что изменилось в интерфейсе: новая навигация, быстрый поиск и единый вид для задач, CRM и чатов.'
  date: 2026-11-25
  class: 'w-96'
---
::

### Метка {#badge}

Пропс `badge` выводит [Badge](/docs/components/badge/) рядом с датой.

::component-code
---
prettier: true
hide:
  - class
ignore:
  - title
  - description
props:
  title: 'Битрикс24: новый интерфейс Air'
  description: 'Рассказываем, что изменилось в интерфейсе: новая навигация, быстрый поиск и единый вид для задач, CRM и чатов.'
  badge: 'Новое'
  class: 'w-96'
---
::

Можно передать любой пропс [Badge](/docs/components/badge/#props), например цвет.

::component-code
---
prettier: true
hide:
  - class
ignore:
  - title
  - description
  - badge.label
  - badge.color
props:
  title: 'Битрикс24: новый интерфейс Air'
  description: 'Рассказываем, что изменилось в интерфейсе: новая навигация, быстрый поиск и единый вид для задач, CRM и чатов.'
  badge:
    label: 'Новое'
    color: 'air-primary'
  class: 'w-96'
---
::

### Картинка {#image}

Пропс `image` выводит картинку над текстом: строку с адресом или объект с атрибутами `<img>`.

::framework-only
#nuxt
:::note
Если установлен [`@nuxt/image`](/docs/getting-started/integrations/image/), вместо `img` используется `<NuxtImg>`.
:::
::

::component-code
---
prettier: true
hide:
  - class
ignore:
  - title
  - description
  - date
props:
  title: 'Битрикс24: новый интерфейс Air'
  description: 'Рассказываем, что изменилось в интерфейсе: новая навигация, быстрый поиск и единый вид для задач, CRM и чатов.'
  image: '/b24ui/assets/demo/b24rich_new.png'
  date: 2026-11-25
  class: 'w-96'
---
::

### Авторы {#authors}

Пропс `authors` выводит авторов компонентом [User](/docs/components/user/) — массив объектов с полями:

- `name?: string`{lang="ts-type"}
- `description?: string`{lang="ts-type"}
- `avatar?: Omit<AvatarProps, 'size'>`{lang="ts-type"}
- `chip?: boolean | Omit<ChipProps, 'size' | 'inset'>`{lang="ts-type"}
- `size?: UserProps['size']`{lang="ts-type"}
- `orientation?: UserProps['orientation']`{lang="ts-type"}

Можно передать любой пропс [Link](/docs/components/link/#props), например `to` и `target`.

::component-code
---
prettier: true
hide:
  - class
external:
  - authors
externalTypes:
  - UserProps[]
ignore:
  - title
  - description
  - date
  - image
  - authors
props:
  title: 'Битрикс24: новый интерфейс Air'
  description: 'Рассказываем, что изменилось в интерфейсе: новая навигация, быстрый поиск и единый вид для задач, CRM и чатов.'
  image: '/b24ui/assets/demo/b24rich_new.png'
  date: 2026-11-25
  authors:
    - name: Мария Петрова
      description: Редактор блога
      avatar:
        src: '/b24ui/avatar/employee.png'
        loading: lazy
      to: https://github.com/bx-shef
      target: _blank
  class: 'w-96'
---
::

Если авторов больше одного, они выводятся компонентом [AvatarGroup](/docs/components/avatar-group/).

::component-code
---
prettier: true
hide:
  - class
external:
  - authors
externalTypes:
  - UserProps[]
ignore:
  - title
  - description
  - date
  - image
  - authors
props:
  title: 'Битрикс24: новый интерфейс Air'
  description: 'Рассказываем, что изменилось в интерфейсе: новая навигация, быстрый поиск и единый вид для задач, CRM и чатов.'
  image: '/b24ui/assets/demo/b24rich_new.png'
  date: 2026-11-25
  authors:
    - name: Мария Петрова
      description: Редактор блога
      avatar:
        src: '/b24ui/avatar/employee.png'
        loading: lazy
      to: https://github.com/bx-shef
      target: _blank
    - name: AI-помощник
      description: Соавтор
      avatar:
        src: '/b24ui/avatar/assistant.png'
        loading: lazy
      to: https://github.com/bx-shef/b24-ui
      target: _blank
  class: 'w-96'
---
::

### Ссылка {#link}

Можно передать любой пропс [`<NuxtLink>`](https://nuxt.com/docs/api/components/nuxt-link), например `to`, `target`, `rel`. Ссылкой становится вся карточка.

::component-code
---
prettier: true
hide:
  - class
ignore:
  - title
  - description
  - date
  - image
  - target
props:
  title: 'Битрикс24: новый интерфейс Air'
  description: 'Рассказываем, что изменилось в интерфейсе: новая навигация, быстрый поиск и единый вид для задач, CRM и чатов.'
  image: '/b24ui/assets/demo/b24rich_new.png'
  date: 2026-11-25
  to: 'https://github.com/bx-shef/b24-ui'
  target: _blank
  class: 'w-96'
---
::

### Вариант {#variant}

Пропс `variant` меняет вид карточки: `outline` (по умолчанию), `soft`, `subtle`, `ghost`, `naked`.

::component-code
---
prettier: true
hide:
  - class
ignore:
  - title
  - description
  - date
  - image
  - to
  - target
props:
  title: 'Битрикс24: новый интерфейс Air'
  description: 'Рассказываем, что изменилось в интерфейсе: новая навигация, быстрый поиск и единый вид для задач, CRM и чатов.'
  image: '/b24ui/assets/demo/b24rich_new.png'
  date: 2026-11-25
  to: 'https://github.com/bx-shef/b24-ui'
  target: _blank
  variant: naked
  class: 'w-96'
---
::

::note
Вид зависит и от того, есть ли у карточки `to` и `image`: у ссылки — подсветка при наведении, у картинки — увеличение.
::

### Ориентация {#orientation}

Пропс `orientation` ставит картинку рядом с текстом (`horizontal`). По умолчанию — `vertical`.

::component-code
---
prettier: true
ignore:
  - title
  - description
  - date
  - image
  - to
  - target
props:
  title: 'Битрикс24: новый интерфейс Air'
  description: 'Рассказываем, что изменилось в интерфейсе: новая навигация, быстрый поиск и единый вид для задач, CRM и чатов.'
  image: '/b24ui/assets/demo/b24rich_new.png'
  date: 2026-11-25
  to: 'https://github.com/bx-shef/b24-ui'
  target: _blank
  orientation: horizontal
  variant: outline
---
::

## API

### Пропсы {#props}

:component-props

### Слоты {#slots}

:component-slots

## Тема {#theme}

:component-theme
