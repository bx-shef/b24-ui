# FilterPanel · локальный QA #593

[Интеграция фильтра, хранение состояния и события](./filter-integration.md)

Хост хранит последний применённый снимок. Панель редактирует его копию и передаёт новый снимок обработчику `@apply`. Хост сбрасывает страницу и загружает данные с учётом фильтра, поиска, сортировки и пагинации.

Пример из [страницы /filter-source](../playgrounds/nuxt/app/pages/filter-source.vue). Используйте состояние и обработчики из её `<script setup>`. В разделах «Сделки» и «Компании» свои схемы полей, личные пресеты с редактируемым начальным набором, применённые условия, поиск, сортировка и страница. Хост переключает раздел через `switchSource` и восстанавливает его снимок. В `personalScope` он передаёт область личного пресета для текущего раздела.

```vue
<B24Select
  aria-label="Раздел CRM"
  :items="sources"
  :model-value="scope.dataset"
  :disabled="saving"
  @update:model-value="switchSource"
/>
<B24FilterPanel
  :key="JSON.stringify([scope.memberId, scope.install, scope.user, scope.context, scope.dataset, scope.revision, mode])"
  :model-value="applied"
  :defaults="defaults"
  :fields="fields"
  :presets="presets"
  inline-preset
  :persisted-preset="saved"
  :loading="saving"
  :error="presetError"
  @update:visible-fields="saveLayout"
  @apply="apply"
  @cancel="cancelPreset"
>
  <template #presets="{ draft, select, replace, invalid, persistedPreset, detachPreset }">
    <div v-if="editing">
      <B24Input v-model="editName" aria-label="Название фильтра" :disabled="saving" />
      <B24Button
        label="Сохранить"
        :loading="saving"
        :disabled="!editName.trim() || invalid"
        @click="updatePreset(draft, select)"
      />
      <B24Button label="Отменить" :disabled="saving" @click="stopEdit(replace)" />
    </div>
    <B24PresetList
      v-else
      :items="presets"
      :edit-preset="p => startEdit(p, draft, replace)"
      :scope="personalScope"
      :draft="draft"
      :persisted-preset="persistedPreset"
      :loading="saving"
      :error="presetError"
      @select="selectPreset($event, select)"
      @preset-save="savePreset"
      @preset-delete="p => removePreset(p, draft, detachPreset)"
      @move="movePreset"
      @restore="editPresets(store => store.layout(presets))"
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
    <B24FieldCatalogDialog
      mode="filter"
      live
      :fields="catalog"
      :model-value="visibleFields"
      :defaults="defaults.visibleFields"
      @update:model-value="setFields"
    >
      <B24Button label="Добавить поле" size="sm" color="air-tertiary-accent" />
    </B24FieldCatalogDialog>
  </template>
</B24FilterPanel>
```

При смене портала, установки, пользователя, контекста, источника, ревизии схемы или прав доступа пересоздайте панель и редакторы по ключу. В примере режим `mode` управляет сценариями QA, включая отказ в доступе. В рабочей интеграции включайте в ключ ревизию ACL, которая меняется при каждом обновлении прав. Это очищает локальные черновики и кэш имён сущностей.

## Поиск и условия

Без `searchField` текст поиска хранится отдельно в `FilterSnapshot.search`. В playground хост передаёт его локальному источнику, который ищет все введённые слова и учитывает структурированные условия при получении строк и количества. Поиск не записывается в пресет. Если задан `searchField`, панель формирует условие этого поля с оператором `searchOperator` (по умолчанию `contains`); выбирайте оператор, поддерживаемый текущей схемой.

По умолчанию панель помещает выбранный пресет первой группой AND, а дополнительные условия располагает рядом. В строке фильтра появляется один токен пресета. Для плоских AND-пресетов параметр `inline-preset` показывает их условия в обычных редакторах полей. При изменении собственного условия такого пресета панель превращает его условия в обычные условия черновика и снимает токен пресета. Исходная сохранённая запись остаётся доступной для повторного выбора. Выбранный режим применяется к черновику, а кнопку «Найти» нажимают для отправки всего снимка хосту.

## Пресеты и порядок полей

В примере все начальные пресеты передаются через `initialPersonal`. Их можно редактировать, перемещать и удалять. Булавка определяет единственный выбор по умолчанию. См. [проверку пресетов](./filter-presets.md).

- Перетаскивайте поле за ручку. Стрелки вверх и вниз на ручке меняют его положение с клавиатуры. Каталог «Добавить поле» меняет состав видимых полей.
- Скрытие поля сохраняет его условие. Кнопка «Вернуть поля по умолчанию» восстанавливает видимость и порядок.
- По умолчанию поиск запускается через 500 мс после последнего ввода. Для паузы в одну секунду задайте `:search-delay="1000"`, для ручного режима `:search-delay="false"`. Свободный поиск использует уже применённые условия и сохраняет черновик полей.
- «Найти» и Enter в строке поиска применяют проверенный снимок и начинают выдачу с первой страницы.
- «Сбросить» и крестик строки очищают поиск и условия, сохраняя порядок видимых полей. Удаление токена меняет последний применённый снимок.
- Escape и клик снаружи отменяют неподтверждённые значения, сохраняя состав и порядок полей.
- Ошибка сохранения блокирует применение до её устранения. Используйте `replace` для замены снимка в слоте пресетов.

При ширине до 699 px панель открывается в Modal, выше используется Popover. Проверьте также вложенные селекторы, перестановку полей и возврат фокуса при закрытии.

## Подпись условия в строке поиска

По умолчанию равенство отображается как «Название: Без названия». В схеме поля задайте `chipPrefix: 'Сделка:'` для своей подписи со знаком разделения или `chipPrefix: ''`, чтобы вывести только значение. Настройка применяется при создании плашки. Название в форме и оператор запроса сохраняются.

## Адаптивная строка поиска

Ширина контейнера определяет режим строки. Если для пустого ввода осталось меньше 112 пикселей, место занимают плашки и кнопки. Лупа открывает пустой ввод или запускает поиск сразу, если текст уже введён. При ширине до 350 пикселей закрытая строка показывает воронку с количеством применённых плашек. В открытом состоянии ширина до 140 пикселей отводится вводу целиком. На телефоне поиск доступен сверху в окне фильтра.

Панель сразу сообщает об изменении раскладки через `update:visibleFields`. Ключи передаются в порядке показа, без значений фильтра. Включите `live` в FieldCatalogDialog для передачи выбора при каждом переключении. «Применить» закрывает каталог с текущим выбором. «Отменить» восстанавливает набор на момент открытия и закрывает каталог. В демонстрации раскладка обычного фильтра хранится в localStorage отдельно для каждой сущности.
