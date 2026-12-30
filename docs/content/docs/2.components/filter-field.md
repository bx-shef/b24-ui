---
title: FilterField
description: Редактирование одного условия черновика фильтра.
---

## Использование :badge{label="Soon" class="align-text-top"}

Передайте поле из схемы текущего источника. Сохраняйте черновик отдельно от применённых условий. При отмене восстановите снимок и пересоздайте редактор по ключу.

```vue
<B24FilterField
  :key="revision"
  v-model="condition"
  :field="field"
  timezone="Europe/Minsk"
  locale="ru-RU"
  @invalid="reason = $event"
/>
```

## Примеры

См. playground «filter-field». Для денег задайте validation.currencies или validation.currency, границы min и max в виде десятичных строк. Операторы in и notIn работают с массивом. Варианты enum загружает хост через listOptions, передавая field.options и состояния loading/error. Для связи слот entity получает field, value, multiple и update. Передайте multiple в EntitySelector, чтобы режим выбора следовал текущему оператору. Значения с exists всегда логические.

## API

modelValue — FilterCondition или undefined. update:modelValue отдаёт только проверенное условие или его сброс. Блокируйте применение при invalid с причиной. При disabled редактор сохраняет значение. Недоступные поля показывают причину. Условие empty или filled хранит null, отсутствие условия представлено undefined. Оператор contains требует явного разрешения источника.

OperatorCodec проверяет значения в обоих направлениях. Даты с оператором равенства сохраняют FilterPeriod с часовым поясом. periodBounds вычисляет включительное начало и исключительный конец. Неделя начинается по локали, последняя дата диапазона включена, последние N дней включают сегодня, следующие N начинаются завтра. Это соглашения QA, требующие сверки с источником. Любая дата очищает условие. Подписи редактора русские, locale управляет календарём.
