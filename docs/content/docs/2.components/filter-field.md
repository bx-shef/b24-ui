---
title: FilterField
description: Редактирование одного условия черновика фильтра.
category: filter
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/23174ff422b6e82c9cc906633e8ffa98ed2c1b37/src/runtime/components/FilterField.vue
---

[Фильтрация — общий пример сделок и компаний](/docs/components/filter/#fields)

## Использование :badge{label="Soon" class="align-text-top"} {#usage}

```ts
import B24FilterField from '@bxshefby/b24ui-nuxt/components/FilterField.vue'
```

Передайте поле из схемы текущего источника. Сохраняйте черновик отдельно от применённых условий. При отмене восстановите снимок и пересоздайте редактор по ключу.

При смене портала, установки, пользователя, контекста, источника, ревизии схемы или прав доступа (ACL) обязательно пересоздайте панель и редактор, даже если ID полей и сущностей совпадают. Редактор кэширует имена выбранных сущностей до размонтирования. Меняйте ключ при каждом изменении области или прав, чтобы имена из прежнего контекста не появлялись в новом. В примере `aclRevision` меняется при каждом обновлении прав.

```vue
<B24FilterField
  :key="JSON.stringify([scope.memberId, scope.install, scope.user, scope.context, scope.dataset, scope.revision, aclRevision])"
  v-model="condition"
  :field="field"
  timezone="Europe/Minsk"
  locale="ru-RU"
  @invalid="reason = $event"
/>
```

## Примеры {#examples}

::component-example
---
name: 'filter-field-basic-example'
collapse: true
---
::

См. playground «filter-field». Для денег задайте validation.currencies или validation.currency, границы min и max в виде десятичных строк. Операторы in и notIn работают с массивом. Варианты enum загружает хост через listOptions, передавая field.options и состояния loading/error. Для связи слот entity получает field, value, multiple и update. Передайте multiple в EntitySelector, чтобы режим выбора следовал текущему оператору. Значения с exists всегда логические.

### Очистка и проверка значений {#clearing}

| Тип поля | Как убрать ограничение |
| --- | --- |
| `number`, `integer`, `decimal`, `money` | Очистите число или обе границы диапазона. Одной границы недостаточно. Значение `0` остаётся условием. |
| `date`, `datetime` | Выберите «Любая дата». Для точной даты выберите день, для диапазона укажите обе даты. |
| `boolean` | Выберите «Не учитывать». «Нет» передаёт `false`. |
| `enum`, `entity` | При множественном выборе удалите последнее значение. |
| `string` | Снимите метку в панели. Пустая строка при равенстве остаётся значением. |
| `unknown` | Встроенного редактора нет. Используйте собственный редактор и проверку операции в панели. |

Enter в числовом поле сам по себе не применяет черновик. Передайте обе функции слота панели, как в [примере](/docs/components/filter-panel#simple). При неверном вводе редактор сообщает об ошибке через `invalid`. После исправления или полной очистки числового поля блокировка снимается.

## API {#api}

| Свойство | Тип и назначение |
| --- | --- |
| `field` | Обязательная схема `FieldSchema` с типом поля, правами и операторами. |
| `modelValue` | `FilterCondition` с ключом поля, оператором и значением. |
| `disabled`, `loading`, `error` | Два логических флага и строка внешней ошибки. Все три состояния блокируют ввод. |
| `locale`, `timezone` | Строки, по умолчанию `ru-RU` и `UTC`. |
| `class` | Классы контейнера редактора. |

Типы свойств и событий доступны как `FilterFieldProps` и `FilterFieldEmits` из `@bxshefby/b24ui-nuxt`. Событие `invalid` передаёт текст ошибки или `undefined` после исправления. Слот `entity` типа `FilterFieldSlots` получает `field`, `value: EntityOption[]`, `multiple`, `update` и функции темы `b24ui`. Подключите [EntitySelector](/docs/components/entity-selector). Публичных методов нет.

### Ограничения и частые ошибки {#limitations}

modelValue — FilterCondition или undefined. update:modelValue отдаёт только проверенное условие или его сброс. Блокируйте применение при invalid с причиной. При disabled редактор сохраняет значение. Недоступные поля показывают причину. Условие empty или filled хранит null, отсутствие условия представлено undefined. Оператор contains требует явного разрешения источника.

OperatorCodec проверяет значения в обоих направлениях. Даты с оператором равенства сохраняют FilterPeriod с часовым поясом. periodBounds вычисляет включительное начало и исключительный конец. Неделя начинается по локали, последняя дата диапазона включена, последние N дней включают сегодня, следующие N начинаются завтра. Это соглашения QA, требующие сверки с источником. Любая дата очищает условие. Подписи редактора русские, locale управляет календарём.

## Тема {#theme}

Передайте `class` для корневого элемента. Через `b24ui` можно изменить начертание подписи. В примере `bindings` содержит свойства компонента из раздела [«Использование»](#usage).

```vue
<B24FilterField
  v-bind="bindings"
  class="min-w-0"
  :b24ui="{ label: 'font-semibold' }"
/>
```

:component-theme
