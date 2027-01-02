---
title: Drawer
description: 'Выдвижная шторка с плавными анимациями появления и скрытия.'
category: overlay
keywords:
  - bottom sheet
  - action sheet
  - mobile sheet
  - шторка
  - нижняя шторка
  - выдвижная панель снизу
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/Drawer.vue
  - label: Nuxt UI
    iconName: NuxtIcon
    to: https://ui.nuxt.com/docs/components/drawer
  - label: Drawer
    avatar:
      src: /b24ui/avatar/rekaui.svg
    to: https://reka-ui.com/docs/components/drawer
---

## Использование {#usage}

Поместите кнопку открытия в слот по умолчанию. В `title` передайте доступное название шторки, в `description` — краткое описание. Содержимое добавьте через `#body`, действия под ним — через `#footer`, а действия рядом с заголовком — через `#actions`. Слот `#content` заменяет всю внутреннюю разметку.

::component-example
---
prettier: true
name: 'drawer-example'
---
::

### Заголовок {#title}

Пропс `title` задаёт заголовок в шапке Drawer.

::component-code
---
prettier: true
props:
  title: 'Drawer с заголовком'
slots:
  default: |

    <B24Button label="Открыть" />

  body: |

    <Placeholder class="h-48" />
---

:b24-button{label="Открыть"}

#body
:placeholder{class="h-48"}
::

### Описание {#description}

Пропс `description` задаёт описание в шапке Drawer.

::component-code
---
prettier: true
ignore:
  - title
props:
  title: 'Drawer с описанием'
  description: 'Проверьте адрес перед отправкой.'
slots:
  default: |
    
    <B24Button label="Открыть" />

  body: |

    <Placeholder class="h-48" />
---

:b24-button{label="Открыть"}

#body
:placeholder{class="h-48"}
::

### Кнопка закрытия {#close}

Передайте `close`, чтобы показать кнопку закрытия в шапке. По умолчанию кнопка скрыта. Настройте её пропсами [Button](/docs/components/button/) в объекте `close` или замените через `#close`. `close-icon` меняет иконку. Слот `#actions` расположен рядом с кнопкой.

::component-code
---
prettier: true
props:
  title: 'Настройки уведомлений'
  close: true
  closeIcon: 'i-bx24-actions-cross-50'
slots:
  default: |
    <B24Button label="Открыть" />
  body: |
    <Placeholder class="h-48" />
---

:b24-button{label="Открыть"}

#body
:placeholder{class="h-48"}
::

### Сторона {#side}

Для привязки к направлению текста задайте `side="start"` или `side="end"`. Сторона закрывающего жеста следует за панелью.

Пропс `side` задаёт край, у которого открывается Drawer и в сторону которого его можно смахнуть. Доступны `bottom`, `top`, `left` и `right`. По умолчанию шторка появляется снизу (`bottom`).

::component-code
---
prettier: true
props:
  side: 'right'
  title: 'Детали заказа'
  close: true
slots:
  default: |
    <B24Button label="Открыть" />
  body: |
    <Placeholder class="min-h-64 w-72 max-w-full" />
---

:b24-button{label="Открыть"}

#body
:placeholder{class="min-h-64 w-72 max-w-full"}
::

### Отступ от краёв {#inset}

По умолчанию `inset` включён и шторка отступает от краёв. Передайте `:inset="false"`, чтобы убрать отступы.

::component-code
---
prettier: true
props:
  title: 'Детали заказа'
  close: true
  inset: false
slots:
  default: |
    <B24Button label="Открыть" />
  body: |
    <Placeholder class="h-48" />
---

:b24-button{label="Открыть"}

#body
:placeholder{class="h-48"}
::

### Ручка {#handle}

Передайте `handle`, чтобы показать ручку. По умолчанию она скрыта. Ручка подсказывает, что шторку можно перетаскивать. Жест доступен и без ручки.

### Только ручка {#handle-only}

В Bitrix24 UI пропс `handle-only` ограничивает перетаскивание ручкой и автоматически её показывает. Если вы заменили внутреннюю разметку через `#content`, добавьте `data-reka-swipe-ignore` к своему блоку, чтобы перетаскивание с него не начиналось.

::component-code
---
prettier: true
props:
  title: 'Перетаскивание за ручку'
  handleOnly: true
  close: true
slots:
  default: |
    <B24Button label="Открыть" />
  body: |
    <Placeholder class="h-48" />
---

:b24-button{label="Открыть"}

#body
:placeholder{class="h-48"}
::

### Положения при перетаскивании {#snap-points}

Пропс `snap-points` задаёт положения шторки. Точки остановки работают только для `side="top"` и `side="bottom"`. Боковые шторки открываются полностью и игнорируют эти параметры. Числа от 0 до 1 задают долю доступного размера, числа больше 1 — пиксели, строки вроде `'320px'` или `'20rem'` — размер в единицах CSS. Передайте точки от меньшей к большей. Для управления текущим положением используйте `v-model:snap-point`. `default-snap-point` задаёт начальное положение. Если оно не указано и модель не привязана, шторка открывается полностью.

::component-example
---
prettier: true
name: 'drawer-snap-points-example'
options:
  - name: 'inset'
    label: 'inset'
    default: true
    items:
      - true
      - false
---
::

### Оверлей {#overlay}

Пропс `overlay` определяет, есть ли у Drawer оверлей. По умолчанию `true`.

::component-code
---
prettier: true
props:
  overlay: false
slots:
  default: |

    <B24Button label="Открыть" />

  content: |

    <Placeholder class="h-48 m-4" />
---

:b24-button{label="Открыть"}

#content
:placeholder{class="h-48 m-4"}
::

### Модальный режим {#modal}

Пропс `modal` определяет, блокирует ли Drawer взаимодействие с контентом вне него. По умолчанию `true`.

::note
Когда `modal` равен `false`, оверлей скрывается и контент вне Drawer остаётся доступным. Для удержания фокуса внутри шторки при доступном для щелчков фоне задайте `modal="trap-focus"` и `:overlay="false"`.
::

::component-code
---
prettier: true
props:
  modal: false
slots:
  default: |

    <B24Button label="Открыть" />

  content: |

    <Placeholder class="h-48 m-4" />
---

:b24-button{label="Открыть"}

#content
:placeholder{class="h-48 m-4"}
::

### Закрытие вне Drawer {#dismissible}

Пропс `dismissible` определяет, закрывается ли Drawer по щелчку вне него, по клавише Escape или при смахивании. По умолчанию `true`.

::note
При заблокированной попытке закрытия срабатывает `close:prevent`. Кнопка `close` по-прежнему закрывает шторку.
::

::tip
Чтобы фон при открытом Drawer оставался доступным и Drawer не закрывался, объедините `modal: false` и `dismissible: false`.
::

::component-example
---
prettier: true
name: 'drawer-dismissible-example'
---
::

## Примеры {#examples}

### Управление состоянием открытия {#control-open-state}

Состоянием открытия управляют пропс `default-open` или директива `v-model:open`.

::component-example
---
prettier: true
name: 'drawer-open-example'
---
::

::note
В этом примере с помощью [`defineShortcuts`](/docs/composables/define-shortcuts/) Drawer открывается и закрывается клавишей :kbd{value="O"}.
::

::tip
Так триггер можно вынести за пределы Drawer или убрать совсем.
::

### Выбор адаптивного окна {#responsive-drawer}

Для формы используйте один [Modal](/docs/components/modal/#sheet). На ширине меньше 768 CSS px он открывается снизу, а при расширении окна сохраняет введённый адрес. [Slideover](/docs/components/slideover/#sheet) на телефоне занимает почти всю высоту. Выбирайте Drawer, когда пользователь должен управлять шторкой жестом перетаскивания.

::component-example
---
prettier: true
name: 'drawer-responsive-example'
---
::

### Вложенные Drawer {#nested-drawers}

Вложенные Drawer образуют стек автоматически. При закрытии верхней шторки пользователь возвращается к предыдущей.

::component-example
---
prettier: true
name: 'drawer-nested-example'
---
::

### Слот footer {#with-footer-slot}

Слот `#footer` добавляет контент после тела Drawer.

::component-example
---
prettier: true
collapse: true
name: 'drawer-footer-slot-example'
---
::

### С командной палитрой {#with-command-palette}

Внутри содержимого Drawer можно использовать [CommandPalette](/docs/components/command-palette/).

::component-example
---
collapse: true
name: 'drawer-command-palette-example'
---
::

::note
В этом примере `useLazyFetch` с `immediate: false` загружает данные только при открытии Drawer.
::

## API

### Пропсы {#props}

:component-props

### Слоты {#slots}

:component-slots

### События {#emits}

:component-emits

## Доступность {#accessibility}

Задайте `title` или слот `#title`, чтобы у шторки было доступное имя. Если меняете всю разметку через `#content`, сохраните заголовок и добавьте видимое действие закрытия. При `:dismissible="false"` оставьте кнопку закрытия в шапке или явное действие в подвале. Для программного открытия используйте `v-model:open`.

## Тема {#theme}

:component-theme
