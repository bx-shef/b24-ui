---
title: DashboardSidebar
description: 'Боковое меню дашборда с изменяемым размером и возможностью сворачивания.'
category: dashboard
keywords:
  - боковое меню дашборда
  - левое меню
  - меню дашборда
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/DashboardSidebar.vue
  - label: Nuxt UI
    iconName: NuxtIcon
    to: https://ui.nuxt.com/docs/components/dashboard-sidebar
---

## Использование {#usage}

Компонент DashboardSidebar показывает боковое меню в составе DashboardGroup. Для самостоятельного меню используйте [Sidebar](/docs/components/sidebar/). Состояние DashboardSidebar (размер, свёрнутость и другое) сохраняется по пропсам `storage` и `storage-key` компонента [DashboardGroup](/docs/components/dashboard-group/#props).

Используйте его в слоте по умолчанию компонента [DashboardGroup](/docs/components/dashboard-group/):

```vue [layouts/dashboard.vue]{3}
<template>
  <B24DashboardGroup>
    <B24DashboardSidebar />

    <slot />
  </B24DashboardGroup>
</template>
```

::warning
С пропсом `resizable` у компонента нет единого корневого элемента, поэтому при переходах между страницами или если нужен единый корень для раскладки, оберните его в контейнер (например, `<div class="flex flex-1">`).
::

Слоты `header`, `default` и `footer` настраивают боковое меню, а слоты `body` и `content` — его мобильное меню.

::component-example
---
collapse: true
name: 'dashboard-sidebar-example'
class: '!p-0 !justify-start'
props:
  class: '!min-h-98 h-140'
---
::

::note
Чтобы свернуть меню, перетащите его к левому краю экрана.
::

### Изменяемый размер {#resizable}

Пропс `resizable` делает размер бокового меню изменяемым.

::component-code
---
prettier: true
hide:
  - class
props:
  resizable: true
  class: '!min-h-96'
slots:
  default: |

    <Placeholder class="ms-2 h-96" />
class: '!p-0 !justify-start'
---

:placeholder{class="ms-2 h-96"}
::

### Сворачивание {#collapsible}

Пропс `collapsible` позволяет сворачивать боковое меню, когда его перетаскивают к краю экрана.

::warning
Если боковое меню не **collapsible**, компонент [`DashboardSidebarCollapse`](/docs/components/dashboard-sidebar-collapse/) ничего не сделает.
::

::component-code
---
prettier: true
ignore:
  - resizable
hide:
  - class
props:
  resizable: true
  collapsible: true
  class: '!min-h-96'
slots:
  default: |

    <Placeholder class="ms-2 h-96" />
class: '!p-0 !justify-start'
---

:placeholder{class="ms-2 h-96"}
::

::tip{to="#slots"}
Состояние `collapsed` доступно в слот-пропсах, поэтому содержимое свёрнутого меню можно настроить.
::

### Размер {#size}

Пропсы `min-size`, `max-size`, `default-size` и `collapsed-size` задают размер бокового меню. Числа читаются в единице пропса `unit` компонента [DashboardGroup](/docs/components/dashboard-group/#props): `px` (по умолчанию), `rem` или `%`.

::component-code
---
prettier: true
ignore:
  - resizable
  - collapsible
hide:
  - class
props:
  resizable: true
  collapsible: true
  minSize: 200
  defaultSize: 240
  maxSize: 250
  collapsedSize: 66
  class: '!min-h-96'
slots:
  default: |

    <Placeholder class="ms-2 h-96" />
class: '!p-0 !justify-start'
---

:placeholder{class="ms-2 h-96"}
::

Значения по умолчанию зависят от единицы группы :badge{label="2.21+" class="align-text-top"}:

| `unit` | `min-size` | `max-size` | `default-size` | `collapsed-size` |
|---|---|---|---|---|
| `px` | `200` | `250` | `240` | `66` |
| `rem` | `12.5` | `15.625` | `15` | `4.125` |
| `%` | `10` | `20` | `15` | `0` |

Набор `rem` — те же пиксели, делённые на 16. Для `%` пиксельного эквивалента нет (он зависит от ширины окна), поэтому там значения Nuxt UI; чтобы свёрнутое меню оставалось полосой значков, задайте `collapsed-size` явно или выберите `px`.

::note
Размер и признак сворачивания запоминаются вместе с единицей. Если поменять `unit` у `DashboardGroup`, сохранённый под другой единицей размер не читается — меню начинает с `default-size`. Значение, сохранённое без единицы (до этой версии), считается пикселями.
::

### Фиксированная панель со сворачиванием {#fixed-collapse}

Без `resizable` ширину не перетаскивают: меню стоит на `default-size` и сворачивается до `collapsed-size` кнопкой [`DashboardSidebarCollapse`](/docs/components/dashboard-sidebar-collapse/). `:persistent="false"` у `DashboardGroup` отключает запоминание: после перезагрузки меню снова развёрнуто.

::component-example
---
collapse: true
iframe:
  height: 500px;
  class: 'max-w-[1000px]'
overflowHidden: true
name: 'dashboard-sidebar-fixed-example'
props:
  class: 'w-full'
---
::

### Шторка ниже `lg` {#slideover-below-lg}

Колонка бокового меню видна от `lg` (1024 px). Ниже её нет: меню открывается шторкой (`mode`) по кнопке [`DashboardSidebarToggle`](/docs/components/dashboard-sidebar-toggle/). Кнопка встроена в [`DashboardNavbar`](/docs/components/dashboard-navbar/), поэтому navbar (или своя кнопка `DashboardSidebarToggle`) нужен на каждой странице — иначе на узком экране меню не открыть.

::component-example
---
collapse: true
iframe:
  height: 500px;
  class: 'max-w-[1000px]'
iframeMobile: true
overflowHidden: true
name: 'dashboard-sidebar-slideover-example'
props:
  class: 'w-full'
---
::

### Сторона {#side}

Пропс `side` меняет сторону бокового меню. По умолчанию `left`.

::component-code
---
prettier: true
ignore:
  - resizable
  - collapsible
  - side
hide:
  - class
props:
  side: 'right'
  resizable: true
  collapsible: true
  class: '!min-h-96'
slots:
  default: |

    <Placeholder class="ms-2 h-96" />
class: '!p-0 !justify-end'
---

:placeholder{class="ms-2 h-96"}
::

### Режим {#mode}

Пропс `mode` меняет режим мобильного меню. По умолчанию `slideover`.

Слот `body` заполняет тело меню (под шапкой), слот `content` — всё меню целиком.

::tip{to="#props"}
Пропс `menu` настраивает мобильное меню бокового меню и подстраивается под выбранный режим.
::

::component-example
---
collapse: true
iframe:
  height: 500px;
  class: 'max-w-[1000px]'
iframeMobile: true
overflowHidden: true
name: 'dashboard-sidebar-mode-example'
options:
  - name: 'mode'
    label: 'mode'
    default: 'drawer'
    items:
      - modal
      - slideover
      - drawer
props:
  class: 'w-full'
---
::

::note
В этих примерах есть компоненты [`DashboardGroup`](/docs/components/dashboard-group/), [`DashboardPanel`](/docs/components/dashboard-panel/) и [`DashboardNavbar`](/docs/components/dashboard-navbar/): они нужны, чтобы показать боковое меню на мобильных устройствах.
::

### Кнопка переключения {#toggle}

Пропс `toggle` настраивает компонент [DashboardSidebarToggle](/docs/components/dashboard-sidebar-toggle/), который показывается на мобильных устройствах.

Кнопку можно настроить любым свойством компонента [Button](/docs/components/button/).

::component-example
---
collapse: true
iframe:
  height: 500px;
  class: 'max-w-[1000px]'
iframeMobile: true
overflowHidden: true
name: 'dashboard-sidebar-toggle-example'
props:
  class: 'w-full'
---
::

### Сторона кнопки {#toggle-side}

Пропс `toggle-side` меняет сторону, с которой стоит кнопка переключения. По умолчанию `left`.

::component-example
---
collapse: true
iframe:
  height: 500px;
  class: 'max-w-[1000px]'
iframeMobile: true
overflowHidden: true
name: 'dashboard-sidebar-toggle-side-example'
props:
  class: 'w-full'
---
::

## Примеры {#examples}

### Управление состоянием открытия {#control-open-state}

Состоянием открытия управляют пропс `open` или директива `v-model:open`.

::note
В этом примере с помощью [`defineShortcuts`](/docs/composables/define-shortcuts/) DashboardSidebar открывается и закрывается клавишей :kbd{value="O"}.
::

::component-example
---
collapse: true
iframe:
  height: 500px;
  class: 'max-w-[1000px]'
iframeMobile: true
overflowHidden: true
name: 'dashboard-sidebar-open-example'
class: '!p-0 !justify-start'
---
::

### Управление состоянием сворачивания {#control-collapsed-state}

Состоянием сворачивания управляют пропс `collapsed` или директива `v-model:collapsed`.

::note
В этом примере с помощью [`defineShortcuts`](/docs/composables/define-shortcuts/) DashboardSidebar сворачивается и разворачивается клавишей :kbd{value="C"}.
::

::component-example
---
name: 'dashboard-sidebar-collapsed-example'
class: '!p-0 !justify-start'
collapse: true
props:
  class: '!min-h-96 h-136'
---
::

## API

### Пропсы {#props}

:component-props

### Слоты {#slots}

:component-slots

## Тема {#theme}

:component-theme
