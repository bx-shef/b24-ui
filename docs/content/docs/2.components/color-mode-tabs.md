---
title: ColorModeTabs
description: 'Переключение между системной, светлой и тёмной темами с помощью вкладок Air.'
category: color-mode
keywords:
  - выбор темы
  - системная тема
  - вкладки
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/v5/src/runtime/components/color-mode/ColorModeTabs.vue
  - label: Tabs
    to: /docs/components/tabs/
    iconName: Bitrix24Icon
---

## Использование {#usage}

Вставьте `B24ColorModeTabs` в панель настроек, чтобы показать все три режима сразу. Для более компактного выбора используйте [ColorModeSelect](/docs/components/color-mode-select/).

:component-code{prefix="color-mode"}

Первая вкладка следует системной теме. Остальные включают светлую или тёмную тему. Компонент читает и меняет ту же настройку, что и [ColorModeButton](/docs/components/color-mode-button/). При принудительно заданной теме переключатель скрыт.

До завершения гидратации выбран системный режим. После загрузки компонент показывает сохранённый выбор. Варианты Air `edge-light` и `edge-dark` отображаются как светлая тема. Открытие страницы сохраняет выбранный вариант.

### Подписи {#labels}

По умолчанию подписи доступны программам чтения с экрана. Чтобы показать их рядом с иконками, переопределите класс слота `label` у [Tabs](/docs/components/tabs/).

```vue
<template>
  <B24ColorModeTabs :b24ui="{ label: 'not-sr-only' }" />
</template>
```

## API

### Пропсы {#props}

:component-props
