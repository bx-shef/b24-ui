---
title: Tree
description: 'Дерево вложенных элементов: отделы, папки Диска, разделы каталога — с выбором и раскрытием веток.'
category: data
keywords:
  - дерево
  - иерархия
  - дерево папок
  - дерево отделов
  - file tree
  - hierarchy
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/Tree.vue
  - label: Nuxt UI
    iconName: NuxtIcon
    to: https://ui.nuxt.com/docs/components/tree
  - label: Tree
    avatar:
      src: /b24ui/avatar/rekaui.svg
    to: https://reka-ui.com/docs/components/tree
---

## Использование {#usage}

Компонент Tree показывает элементы с вложенностью: структуру отделов, папки Диска, разделы каталога товаров. Ветку можно раскрыть и свернуть, элемент — выбрать.

::component-code
---
collapse: true
hide:
  - class
ignore:
  - items
external:
  - items
externalTypes:
  - TreeItem[]
props:
  items:
    - label: 'Отдел продаж/'
      defaultExpanded: true
      children:
        - label: 'Договоры/'
          children:
            - label: 'Договор поставки.docx'
              icon: 'i-bx24-file-type-docx'
            - label: 'Счёт 1045.pdf'
              icon: 'i-bx24-file-type-pdf'
        - label: 'Отчёты/'
          defaultExpanded: true
          children:
            - label: 'План продаж.xlsx'
              icon: 'i-bx24-file-type-xls'
            - label: 'Презентация.pptx'
              icon: 'i-bx24-file-type-pptx'
    - label: 'Регламент.docx'
      icon: 'i-bx24-file-type-docx'
    - label: 'Логотип.png'
      icon: 'i-bx24-file-type-img'
  class: 'w-60'
---
::

### Элементы {#items}

Пропс `items` — массив объектов со свойствами:

- `icon?: IconProp`{lang="ts-type"}
- `label?: string`{lang="ts-type"}
- `trailingIcon?: IconProp`{lang="ts-type"}
- `defaultExpanded?: boolean`{lang="ts-type"}
- `disabled?: boolean`{lang="ts-type"}
- `slot?: string`{lang="ts-type"}
- `children?: TreeItem[]`{lang="ts-type"}
- `onToggle?: (e: TreeItemToggleEvent<TreeItem>) => void`{lang="ts-type"}
- `onSelect?: (e: TreeItemSelectEvent<TreeItem>) => void`{lang="ts-type"}
- `class?: any`{lang="ts-type"}
- `b24ui?: { item?: ClassNameValue, itemWithChildren?: ClassNameValue, link?: ClassNameValue, linkLeadingIcon?: ClassNameValue, linkLabel?: ClassNameValue, linkTrailing?: ClassNameValue, linkTrailingIcon?: ClassNameValue, listWithChildren?: ClassNameValue }`{lang="ts-type"}

::note
Каждому элементу нужен уникальный ключ. Без пропса `get-key` ключом служит `label`. Лучше передать функцию `get-key`, которая вернёт уникальный идентификатор, или указать в `labelKey`, какое свойство брать.
::

::component-code
---
collapse: true
hide:
  - class
ignore:
  - items
external:
  - items
externalTypes:
  - TreeItem[]
props:
  items:
    - label: 'Отдел продаж/'
      defaultExpanded: true
      children:
        - label: 'Договоры/'
          children:
            - label: 'Договор поставки.docx'
              icon: 'i-bx24-file-type-docx'
            - label: 'Счёт 1045.pdf'
              icon: 'i-bx24-file-type-pdf'
        - label: 'Отчёты/'
          defaultExpanded: true
          children:
            - label: 'План продаж.xlsx'
              icon: 'i-bx24-file-type-xls'
            - label: 'Презентация.pptx'
              icon: 'i-bx24-file-type-pptx'
    - label: 'Регламент.docx'
      icon: 'i-bx24-file-type-docx'
    - label: 'Логотип.png'
      icon: 'i-bx24-file-type-img'
  class: 'w-60'
---
::

### Множественный выбор {#multiple}

Пропс `multiple` разрешает выбрать несколько элементов.

::component-code
---
collapse: true
hide:
  - class
ignore:
  - items
external:
  - items
externalTypes:
  - TreeItem[]
props:
  multiple: true
  items:
    - label: 'Отдел продаж/'
      defaultExpanded: true
      children:
        - label: 'Договоры/'
          children:
            - label: 'Договор поставки.docx'
              icon: 'i-bx24-file-type-docx'
            - label: 'Счёт 1045.pdf'
              icon: 'i-bx24-file-type-pdf'
        - label: 'Отчёты/'
          defaultExpanded: true
          children:
            - label: 'План продаж.xlsx'
              icon: 'i-bx24-file-type-xls'
            - label: 'Презентация.pptx'
              icon: 'i-bx24-file-type-pptx'
    - label: 'Регламент.docx'
      icon: 'i-bx24-file-type-docx'
    - label: 'Логотип.png'
      icon: 'i-bx24-file-type-img'
  class: 'w-60'
---
::

### Вложенность {#nested}

Пропс `nested` решает, рисовать ли дерево вложенными списками или одним плоским списком с отступами. По умолчанию `true`.

::component-code
---
collapse: true
hide:
  - class
ignore:
  - items
external:
  - items
externalTypes:
  - TreeItem[]
props:
  nested: false
  items:
    - label: 'Отдел продаж/'
      defaultExpanded: true
      children:
        - label: 'Договоры/'
          children:
            - label: 'Договор поставки.docx'
              icon: 'i-bx24-file-type-docx'
            - label: 'Счёт 1045.pdf'
              icon: 'i-bx24-file-type-pdf'
        - label: 'Отчёты/'
          defaultExpanded: true
          children:
            - label: 'План продаж.xlsx'
              icon: 'i-bx24-file-type-xls'
            - label: 'Презентация.pptx'
              icon: 'i-bx24-file-type-pptx'
    - label: 'Регламент.docx'
      icon: 'i-bx24-file-type-docx'
    - label: 'Логотип.png'
      icon: 'i-bx24-file-type-img'
  class: 'w-60'
---
::

::note{to="#with-virtualization"}
При `nested: false` все элементы стоят на одном уровне, а уровень показан отступом. Так удобнее для виртуализации и перетаскивания.
::

### Цвет {#color}

Пропс `color` задаёт цвет выбранного элемента.

::component-code
---
collapse: true
hide:
  - class
ignore:
  - items
  - defaultValue
external:
  - items
externalTypes:
  - TreeItem[]
props:
  color: air-primary-success
  defaultValue:
    label: 'Регламент.docx'
    icon: 'i-bx24-file-type-docx'
  items:
    - label: 'Отдел продаж/'
      defaultExpanded: true
      children:
        - label: 'Договоры/'
          children:
            - label: 'Договор поставки.docx'
              icon: 'i-bx24-file-type-docx'
            - label: 'Счёт 1045.pdf'
              icon: 'i-bx24-file-type-pdf'
        - label: 'Отчёты/'
          defaultExpanded: true
          children:
            - label: 'План продаж.xlsx'
              icon: 'i-bx24-file-type-xls'
            - label: 'Презентация.pptx'
              icon: 'i-bx24-file-type-pptx'
    - label: 'Регламент.docx'
      icon: 'i-bx24-file-type-docx'
    - label: 'Логотип.png'
      icon: 'i-bx24-file-type-img'
  class: 'w-60'
---
::

### Размер {#size}

Пропс `size` меняет размер дерева.

::component-code
---
collapse: true
hide:
  - class
ignore:
  - items
external:
  - items
externalTypes:
  - TreeItem[]
props:
  size: xl
  items:
    - label: 'Отдел продаж/'
      defaultExpanded: true
      children:
        - label: 'Договоры/'
          children:
            - label: 'Договор поставки.docx'
              icon: 'i-bx24-file-type-docx'
            - label: 'Счёт 1045.pdf'
              icon: 'i-bx24-file-type-pdf'
        - label: 'Отчёты/'
          defaultExpanded: true
          children:
            - label: 'План продаж.xlsx'
              icon: 'i-bx24-file-type-xls'
            - label: 'Презентация.pptx'
              icon: 'i-bx24-file-type-pptx'
    - label: 'Регламент.docx'
      icon: 'i-bx24-file-type-docx'
    - label: 'Логотип.png'
      icon: 'i-bx24-file-type-img'
  class: 'w-60'
---
::

### Значок справа {#trailing-icon}

Пропс `trailing-icon` меняет значок справа у ветки. По умолчанию — `i-bx24-outline-chevron-down-l`.

::note
Значок, заданный у самого элемента, важнее этих пропсов.
::

::component-code
---
collapse: true
hide:
  - class
ignore:
  - items
external:
  - items
externalTypes:
  - TreeItem[]
props:
  trailingIcon: 'i-bx24-actions-arrow-to-the-right'
  items:
    - label: 'Отдел продаж/'
      defaultExpanded: true
      children:
        - label: 'Договоры/'
          trailingIcon: 'i-bx24-outline-chevron-down-l'
          children:
            - label: 'Договор поставки.docx'
              icon: 'i-bx24-file-type-docx'
            - label: 'Счёт 1045.pdf'
              icon: 'i-bx24-file-type-pdf'
        - label: 'Отчёты/'
          defaultExpanded: true
          children:
            - label: 'План продаж.xlsx'
              icon: 'i-bx24-file-type-xls'
            - label: 'Презентация.pptx'
              icon: 'i-bx24-file-type-pptx'
    - label: 'Регламент.docx'
      icon: 'i-bx24-file-type-docx'
    - label: 'Логотип.png'
      icon: 'i-bx24-file-type-img'
  class: 'w-60'
---
::

::tip{to="/docs/getting-started/integrations/icons/nuxt/#set-of-icons"}
Значок по умолчанию — ключ `chevronDown` набора иконок.
::

### Значки раскрытой и свёрнутой ветки {#expanded-icon}

Пропсы `expanded-icon` и `collapsed-icon` задают значок ветки, когда она раскрыта и когда свёрнута. По умолчанию — `i-bx24-solid-folder` и `i-bx24-outline-folder`.

::component-code
---
collapse: true
hide:
  - class
ignore:
  - items
external:
  - items
externalTypes:
  - TreeItem[]
props:
  expandedIcon: 'i-bx24-main-open-book'
  collapsedIcon: 'i-bx24-crm-book-open'
  items:
    - label: 'Отдел продаж/'
      defaultExpanded: true
      children:
        - label: 'Договоры/'
          children:
            - label: 'Договор поставки.docx'
              icon: 'i-bx24-file-type-docx'
            - label: 'Счёт 1045.pdf'
              icon: 'i-bx24-file-type-pdf'
        - label: 'Отчёты/'
          defaultExpanded: true
          children:
            - label: 'План продаж.xlsx'
              icon: 'i-bx24-file-type-xls'
            - label: 'Презентация.pptx'
              icon: 'i-bx24-file-type-pptx'
    - label: 'Регламент.docx'
      icon: 'i-bx24-file-type-docx'
    - label: 'Логотип.png'
      icon: 'i-bx24-file-type-img'
  class: 'w-60'
---
::

::tip{to="/docs/getting-started/integrations/icons/nuxt/#set-of-icons"}
Значки по умолчанию — ключи `folder` и `folderOpen` набора иконок.
::

### Отключение {#disabled}

Пропс `disabled` запрещает любые действия с деревом.

::component-code
---
collapse: true
hide:
  - class
ignore:
  - items
external:
  - items
externalTypes:
  - TreeItem[]
props:
  disabled: true
  items:
    - label: 'Отдел продаж'
      icon: 'i-bx24-outline-folder'
      defaultExpanded: true
      children:
        - label: 'Договоры'
          icon: 'i-bx24-outline-folder'
          children:
            - label: 'Договор поставки.docx'
              icon: 'i-bx24-file-type-docx'
            - label: 'Счёт 1045.pdf'
              icon: 'i-bx24-file-type-pdf'
        - label: 'Отчёты'
          icon: 'i-bx24-outline-folder'
          children:
            - label: 'Квартал'
              icon: 'i-bx24-outline-folder'
              children:
                - label: 'План продаж.xlsx'
                  icon: 'i-bx24-file-type-xls'
                - label: 'Презентация.pptx'
                  icon: 'i-bx24-file-type-pptx'
    - label: 'Регламент.docx'
      icon: 'i-bx24-file-type-docx'
    - label: 'Логотип.png'
      icon: 'i-bx24-file-type-img'
  class: 'w-60'
---
::

::note
Отключить отдельный элемент можно свойством `item.disabled`.
::

## Примеры {#examples}

### Управление выбором {#control-selected-items}

Выбранный элемент (или элементы) задают пропсом `default-value` или директивой `v-model`.

::component-example
---
name: 'tree-model-value-example'
collapse: true
props:
  class: 'w-60'
---
::

::tip
Пропс `get-key` задаёт функцию, которая получает уникальный ключ элемента, когда передан `v-model` или `default-value`.
::

Чтобы элемент нельзя было выбрать, используйте свойство `item.onSelect()`{lang="ts-type"} или общее событие `select`:

::component-example
---
name: 'tree-on-select-example'
collapse: true
props:
  class: 'w-60'
---
::

::note
Так ветку можно раскрыть и свернуть, не выбирая её.
::

### Управление раскрытием {#control-expanded-items}

Передайте ключи раскрытых веток через `default-expanded` или `v-model:expanded`. Ключи хранятся как строки, поэтому для числа `0` используйте `'0'`.

По умолчанию дерево берёт ключ из `value`. Чтобы различать узлы с одинаковой подписью, укажите уникальное поле через `value-key`, например `value-key="id"`. Если значение не строка и не число, дерево использует подпись. Функция `get-key` имеет приоритет. Возвращайте уникальные ключи для всего дерева.

::component-example
---
name: 'tree-expanded-example'
collapse: true
props:
  class: 'w-60'
---
::

Чтобы ветку нельзя было раскрыть, используйте свойство `item.onToggle()`{lang="ts-type"} или общее событие `toggle`:

::component-example
---
name: 'tree-on-toggle-example'
collapse: true
props:
  class: 'w-60'
---
::

::note
Так ветку можно выбрать, не раскрывая и не сворачивая её.
::

### С флажками {#with-checkbox-in-items}

Слот `item-leading` позволяет поставить у элементов [Checkbox](/docs/components/checkbox/). Пропсы `multiple`, `propagate-select` и `bubble-select` включают выбор с учётом родителей и потомков, а события `select` и `toggle` управляют выбором и раскрытием.

::component-example
---
name: 'tree-checkbox-items-example'
collapse: true
props:
  class: 'w-60'
---
::

::note
В примере пропс `as` меняет элементы с `button` на `div`, потому что [Checkbox](/docs/components/checkbox/) тоже отрисовывается как `button`.
::

### Перетаскивание {#with-drag-and-drop}

Композабл [`useSortable`](https://vueuse.org/integrations/useSortable/) из [`@vueuse/integrations`](https://vueuse.org/integrations/README.html) включает перетаскивание элементов дерева. Он работает поверх [Sortable.js](https://sortablejs.github.io/Sortable/).

::component-example
---
prettier: true
collapse: true
name: 'tree-drag-and-drop-example'
---
::

::note
В примере `nested: false`: элементы стоят одним плоским списком, и их можно перетаскивать.
::

### Виртуализация {#with-virtualization}

Пропс `virtualize` включает виртуализацию для длинных списков — `true` или объект с настройками, например `{ estimateSize: 32, overscan: 12 }`.

::warning
С виртуализацией дерево рисуется плоским списком, как при `nested: false`.
::

::component-example
---
prettier: true
name: 'tree-virtualize-example'
props:
  class: 'w-60'
---
::

### Свой слот {#with-custom-slot}

Свойство `slot` позволяет оформить отдельный элемент по-своему.

Доступны слоты:

- `#{{ item.slot }}-wrapper`{lang="ts-type"}
- `#{{ item.slot }}`{lang="ts-type"}
- `#{{ item.slot }}-leading`{lang="ts-type"}
- `#{{ item.slot }}-label`{lang="ts-type"}
- `#{{ item.slot }}-trailing`{lang="ts-type"}

::component-example
---
name: 'tree-custom-slot-example'
collapse: true
props:
  class: 'w-60'
---
::

## API

### Пропсы {#props}

:component-props

### Слоты {#slots}

:component-slots

### События {#emits}

:component-emits

## Тема {#theme}

:component-theme
