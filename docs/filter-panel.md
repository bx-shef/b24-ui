# FilterPanel · локальный QA #593

В #592 строка показывает токены. Для проверки панели добавьте её вместо отдельного триггера.
Хост хранит последний принятый снимок. Панель редактирует копию и никогда не вызывает provider.
Один обработчик меняет состояние запроса и страницу. Загружайте данные один раз по изменению query.

```vue
<FilterPanel
  :key="scopeKey"
  :model-value="snapshot"
  :fields="schema.fields"
  :defaults="defaults"
  :persisted-preset="saved"
  :search-field="titleKey"
  :error="saveError"
  @apply="apply"
  @cancel="discardPresetEdit"
>
  <template #presets="{ draft, select, persistedPreset }">
    <PresetList :draft="draft" :persisted-preset="persistedPreset" @select="select" />
  </template>
  <template #field="{ field, condition, update, invalid }">
    <FilterField :field="field" :model-value="condition" @update:model-value="update" @invalid="invalid" />
  </template>
  <template #catalog="{ visibleFields, setFields }">
    <FieldCatalogDialog mode="filter" :fields="schema.fields" :model-value="visibleFields"
      :defaults="defaults.visibleFields" @update:model-value="setFields" />
  </template>
</FilterPanel>
```

```ts
function apply(next: FilterSnapshot, pageIndex: 0) {
  snapshot.value = next
  query.value = { ...query.value, applied: next.applied, pageIndex }
}
```

Компоненты слотов подключает хост. Используйте отдельное поле поиска с contains. Для точного совпадения задайте search-operator="=" явно. Автоматической замены оператора нет.
Редактор поддерживает одно условие на поле верхнего уровня. Для комбинации с пресетом
панель помещает его первой группой AND, дополнительные условия рядом. Один токен на пресет.
Это гипотеза для QA. Группа внутри пресета не редактируется по отдельным полям.
Хост передаёт только совместимые пресеты текущего контекста и меняет ключ при смене scope.
Сохранение и подтверждение версий находятся вне панели. Слот может перемонтироваться при resize.
Ошибка сохранения блокирует применение. Снимок draft в слоте предназначен для чтения.

- Крестик строки немедленно применяет пустые значения. Удаление чипа меняет последний применённый снимок.
- Сброс значений оставляет порядок полей. Вернуть поля меняет только видимость и порядок.
- По умолчанию заменяет весь черновик. Скрытие поля сохраняет его условие.
- Выбор пресета меняет черновик. Только явное сохранение хостом меняет persistedPreset.
- Escape, клик снаружи и Отменить возвращают исходные значения, в том числе скрытые ID.
- Проверьте стрелки сортировки через Tab и Enter, вложенный селектор и возврат фокуса.
  До 768 px включительно используется Modal, выше — Popover с отдельной прокруткой.
