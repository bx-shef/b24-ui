---
title: ProseIcon
description: 'Иконка набора Битрикс24 прямо в тексте документа.'
category: components
navigation.title: Icon
keywords:
  - иконка в тексте
  - значок
  - icon
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/prose/Icon.vue
  - label: Nuxt UI
    iconName: NuxtIcon
    to: https://ui.nuxt.com/docs/typography/icon
---

## Использование {#usage}

Компонент `icon` вставляет в текст иконку [набора Битрикс24](/docs/getting-started/integrations/icons/nuxt/). Пропс `name` — имя иконки (`i-bx24-…`), все имена — в [каталоге иконок](https://bitrix24.github.io/b24icons/icons/).

::code-preview
Задача выполнена :icon{name="i-bx24-outline-check-l"}, сделка в работе :icon{name="i-bx24-crm-item"}.

#code

```mdc
Задача выполнена :icon{name="i-bx24-outline-check-l"}, сделка в работе :icon{name="i-bx24-crm-item"}.
```

::

::note
Имя, которое не похоже на имя иконки, ничего не рисует.
::

## API

### Пропсы {#props}

:component-props{prose}

## Тема {#theme}

:component-theme{prose}
