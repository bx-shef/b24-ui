---
title: CopyBlock
description: 'Блок кода в потоковом ответе с копированием исходной строки.'
navigation.badge: Soon
category: chat
keywords: [код, копирование, потоковый ответ, ProsePre]
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/CopyBlock.vue
---

## Использование {#usage}

Поместите `CopyBlock` в сообщение помощника. Передайте исходную строку в `text` и необязательное имя файла в `filename`. Пока код поступает частями, задайте `streaming`. Кнопка остаётся на месте, а копирование доступно только после завершения блока.

::component-example
---
name: 'copy-block-example'
collapse: true
---
::

Нажмите «Начать заново», чтобы увидеть незавершённый фрагмент. После остановки потока приложение решает, можно ли копировать частичный ответ. Для этого достаточно снять `streaming`. События `copied` и `error` приходят от [CopyButton](/docs/components/copy-button/#iframe). Если во время записи снова включить `streaming` или изменить `text`, кнопка не запустит резервное копирование старого фрагмента. Если браузер запретил копирование, выделите код в блоке и скопируйте вручную.

## Форматирование {#formatting}

По умолчанию код выводится как текст внутри `pre` и `code`. Основной слот получает `text` для собственного оформления. При копировании сохраняется исходная строка без разметки, номеров строк и имени файла.

В обычной [документации](/docs/typography/code/) у `ProsePre` уже есть кнопка копирования. Если в приложении подключён `ProsePre` и нужна дополнительная проверка готовности блока, отключите встроенную кнопку через `:copy="false"` и передайте компонент в слот. Для подсветки недоверенного кода используйте безопасный рендерер.

```vue
<template>
  <B24CopyBlock v-slot="{ text }" :text="source" :streaming="pending" filename="total.js">
    <ProsePre :code="text" :copy="false"><code>{{ text }}</code></ProsePre>
  </B24CopyBlock>
</template>
```

## API

### Пропсы {#props}

:component-props

### Слоты {#slots}

:component-slots

### События {#emits}

:component-emits

## Тема {#theme}

:component-theme
