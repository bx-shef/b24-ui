# FilterPanel · локальный QA #593

В #592 строка показывает токены. Для проверки панели добавьте её вместо отдельного триггера.
Хост хранит последний принятый снимок. Панель редактирует копию и никогда не вызывает provider.
Один обработчик меняет состояние запроса и страницу. Загружайте данные один раз по изменению query.

Пример из [страницы /filter-source](../playgrounds/nuxt/app/pages/filter-source.vue). Используйте состояние и обработчики из её `<script setup>`. В режиме «Сделки» хост передаёт системные и личные записи в `items`, а в `scope` — область записи личного фильтра. В режиме «Компании» слот пресетов не подключён. Кнопка «Добавить поле» открывает каталог через его слот по умолчанию.

```vue
<B24FilterPanel
  :key="scope.dataset + mode"
  :model-value="applied"
  :defaults="defaults"
  :fields="fields"
  :search-field="deals ? 'crm.deal.title' : 'crm.company.title'"
  search-operator="="
  :persisted-preset="saved"
  @apply="apply"
  @cancel="cancelPreset"
>
  <template v-if="deals" #presets="{ draft, select, persistedPreset }">
    <B24PresetList
      :items="[...system, ...personal]"
      :scope="personalScope"
      :draft="draft"
      :persisted-preset="persistedPreset"
      :loading="saving"
      :error="presetError"
      @select="selectPreset($event, select)"
      @save="savePreset"
      @remove="p => editPresets(store => store.remove(p.scope, p.id, p.revision))"
      @move="(p, index) => editPresets(store => store.layout(personal, { id: p.id, index }))"
      @restore="editPresets(store => store.layout(personal))"
      @reload="editPresets()"
    />
  </template>
  <template #field="{ field, condition, update, invalid }">
    <B24FilterField
      :field="field"
      :model-value="condition"
      timezone="Europe/Minsk"
      @update:model-value="update"
      @invalid="invalid"
    >
      <template #entity="{ value, multiple, update: setEntities }">
        <B24EntitySelector
          :field="field"
          :scope="scope"
          :provider="employees"
          :multiple="multiple"
          :model-value="value"
          @update:model-value="setEntities"
          @invalid="invalid"
        />
      </template>
    </B24FilterField>
  </template>
  <template #catalog="{ visibleFields, setFields }">
    <B24FieldCatalogDialog mode="filter" :fields="catalog" :model-value="visibleFields" :defaults="defaults.visibleFields" @update:model-value="setFields">
      <B24Button label="Добавить поле" size="sm" color="air-tertiary" />
    </B24FieldCatalogDialog>
  </template>
</B24FilterPanel>
```

На этой странице `query` вычисляется из `applied`, сортировки и пагинации. Обработчик `@apply` принимает снимок и индекс страницы 0. Сохранение пресета выполняется отдельно. См. [проверку пресетов](./filter-presets.md).

Для отдельного поиска выберите оператор из схемы поля. Страница использует точное совпадение `=`. Автоматической замены оператора нет.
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
