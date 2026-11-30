---
title: ProseCodeTree
description: 'Дерево файлов и папок проекта рядом с подсвеченным кодом выбранного файла.'
category: components
navigation.title: CodeTree
keywords:
  - дерево файлов
  - структура проекта
  - file tree
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/prose/CodeTree.vue
  - label: Nuxt UI
    iconName: NuxtIcon
    to: https://ui.nuxt.com/docs/typography/code-tree
---

## Использование {#usage}

Компонент `code-tree` собирает блоки кода в дерево файлов: путь берётся из имени файла блока (`[app/app.vue]`), порядок блоков не важен — папки идут первыми, внутри — по алфавиту. Пропс `default-value` выбирает файл, открытый сразу; папки на пути к нему раскрываются.

::code-preview{class="[&>div]:*:my-0 [&>div]:*:w-full"}

:::code-tree{defaultValue="app/app.config.ts"}

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  modules: ['@bxshefby/b24ui-nuxt'],

  css: ['~/assets/css/main.css']
})
```

```css [app/assets/css/main.css]
@import "tailwindcss";
@import "@bxshefby/b24ui-nuxt";
```

```ts [app/app.config.ts]
export default defineAppConfig({
  b24ui: {
    button: {
      defaultVariants: {
        color: 'air-primary-success'
      }
    }
  }
})
```

```vue [app/app.vue]
<template>
  <B24App>
    <NuxtPage />
  </B24App>
</template>
```

```vue [app/pages/index.vue]
<template>
  <B24Button label="Создать сделку" />
</template>
```

```json [package.json]
{
  "name": "b24-app",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "nuxt dev",
    "build": "nuxt build"
  },
  "dependencies": {
    "@bxshefby/b24ui-nuxt": "latest",
    "nuxt": "latest"
  }
}
```

```json [tsconfig.json]
{
  "extends": "./.nuxt/tsconfig.json"
}
```

````md [README.md]
# Приложение Битрикс24

Установите зависимости и запустите сервер разработки:

pnpm install
pnpm dev
````

:::

#code

::::code-collapse{class="[&>div>pre]:rounded-t-none [&>div]:my-0"}

`````mdc
::code-tree{defaultValue="app/app.config.ts"}

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  modules: ['@bxshefby/b24ui-nuxt'],

  css: ['~/assets/css/main.css']
})
```

```css [app/assets/css/main.css]
@import "tailwindcss";
@import "@bxshefby/b24ui-nuxt";
```

```ts [app/app.config.ts]
export default defineAppConfig({
  b24ui: {
    button: {
      defaultVariants: {
        color: 'air-primary-success'
      }
    }
  }
})
```

```vue [app/app.vue]
<template>
  <B24App>
    <NuxtPage />
  </B24App>
</template>
```

```vue [app/pages/index.vue]
<template>
  <B24Button label="Создать сделку" />
</template>
```

```json [package.json]
{
  "name": "b24-app",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "nuxt dev",
    "build": "nuxt build"
  },
  "dependencies": {
    "@bxshefby/b24ui-nuxt": "latest",
    "nuxt": "latest"
  }
}
```

```json [tsconfig.json]
{
  "extends": "./.nuxt/tsconfig.json"
}
```

````md [README.md]
# Приложение Битрикс24

Установите зависимости и запустите сервер разработки:

pnpm install
pnpm dev
````

::
`````

::::

::

Пропс `expand-all` раскрывает все папки сразу.

::note{to="/docs/typography/code/#code-blocks"}
Как и `ProsePre`, `CodeTree` показывает имя файла, значок и кнопку копирования.
::

## API

### Пропсы {#props}

:component-props{prose}

### Слоты {#slots}

:component-slots{prose}

### События {#emits}

:component-emits{prose}

## Тема {#theme}

:component-theme{prose}
