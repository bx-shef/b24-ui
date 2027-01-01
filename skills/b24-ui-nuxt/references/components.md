# Компоненты

Краткий индекс 160+ компонентов. В таблицах перечислены те, что вы используете напрямую; составные части вроде `B24SidebarSection` или `B24DropdownMenuContent` описаны на странице родительского компонента. Подробные спецификации API (пропсы, слоты, события и примеры) — в официальной документации.

Для фильтра с таблицей откройте [общий пример](https://b24-ui.bx-shef.by/raw/docs/components/filter.md) и [рецепт подключения](recipes/data-tables.md).

## Раскладка

| Компонент | Назначение | Документация |
|---|---|---|
| `B24App` | **Обязательная** корневая обёртка — уведомления, подсказки, оверлеи, локализация | [app.md](https://b24-ui.bx-shef.by/raw/docs/components/app.md) |
| `B24Header` | Адаптивная шапка с мобильным меню | [header.md](https://b24-ui.bx-shef.by/raw/docs/components/header.md) |
| `B24Footer` | Подвал со слотами left/right/top/bottom | [footer.md](https://b24-ui.bx-shef.by/raw/docs/components/footer.md) |
| `B24FooterColumns` | Многоколоночный подвал с группами ссылок | [footer-columns.md](https://b24-ui.bx-shef.by/raw/docs/components/footer-columns.md) |
| `B24Main` | Основная область содержимого | [main.md](https://b24-ui.bx-shef.by/raw/docs/components/main.md) |
| `B24Container` | Контейнер по центру с ограниченной шириной | [container.md](https://b24-ui.bx-shef.by/raw/docs/components/container.md) |
| `B24Link` | Расширенная ссылка — NuxtLink/RouterLink с активными состояниями | [link.md](https://b24-ui.bx-shef.by/raw/docs/components/link.md) |
| `B24Splitter` | Группа панелей с изменяемым размером и ручками перетаскивания | [splitter.md](https://b24-ui.bx-shef.by/raw/docs/components/splitter.md) |

## Элементы

| Компонент | Назначение | Документация |
|---|---|---|
| `B24Button` | Кнопки — ссылки, действия, иконки, состояния загрузки | [button.md](https://b24-ui.bx-shef.by/raw/docs/components/button.md) |
| `B24Badge` | Метки, теги, индикаторы статуса | [badge.md](https://b24-ui.bx-shef.by/raw/docs/components/badge.md) |
| `B24Avatar` | Фото пользователей, инициалы, иконки | [avatar.md](https://b24-ui.bx-shef.by/raw/docs/components/avatar.md) |
| `B24AvatarGroup` | Стопка аватаров с ограничением `max` | [avatar-group.md](https://b24-ui.bx-shef.by/raw/docs/components/avatar-group.md) |
| `B24Card` | Контейнер с рамкой, шапкой, телом и подвалом | [card.md](https://b24-ui.bx-shef.by/raw/docs/components/card.md) |
| `B24Alert` | Встроенные сообщения — информация, предупреждение, ошибка, успех | [alert.md](https://b24-ui.bx-shef.by/raw/docs/components/alert.md) |
| `B24Banner` | Липкая полоса объявлений для всего приложения | [banner.md](https://b24-ui.bx-shef.by/raw/docs/components/banner.md) |
| `B24Chip` | Точка-уведомление поверх дочернего элемента | [chip.md](https://b24-ui.bx-shef.by/raw/docs/components/chip.md) |
| `B24Kbd` | Отображение клавиши | [kbd.md](https://b24-ui.bx-shef.by/raw/docs/components/kbd.md) |
| `B24Marquee` | Бегущая строка из слота по умолчанию: `orientation`, `reverse`, `pause-on-hover`, `repeat` (по умолчанию 4), затенение краёв `overlay`; при `prefers-reduced-motion` стоит на месте | [marquee.md](https://b24-ui.bx-shef.by/raw/docs/components/marquee.md) |
| `B24Separator` | Разделительная линия с необязательной подписью | [separator.md](https://b24-ui.bx-shef.by/raw/docs/components/separator.md) |
| `B24Skeleton` | Заглушка на время загрузки | [skeleton.md](https://b24-ui.bx-shef.by/raw/docs/components/skeleton.md) |
| `B24Progress` | Индикатор выполнения | [progress.md](https://b24-ui.bx-shef.by/raw/docs/components/progress.md) |
| `B24ProgressGroup` | Индикатор выполнения из цветных сегментов с легендой | [progress-group.md](https://b24-ui.bx-shef.by/raw/docs/components/progress-group.md) |
| `B24Stat` | Плитка с одним показателем: подпись, значение, пояснение и стрелка динамики | [stat.md](https://b24-ui.bx-shef.by/raw/docs/components/stat.md) |
| `B24BarList` | Горизонтальные полосы для сравнения значений; свой цвет — `item.color` или переменные `--b24ui-bar-list-color` / `--b24ui-bar-list-image`, без `!` | [bar-list.md](https://b24-ui.bx-shef.by/raw/docs/components/bar-list.md) |
| `B24Toast` | Уведомление (показывается через `useToast`) | [toast.md](https://b24-ui.bx-shef.by/raw/docs/components/toast.md) |
| `B24Toggle` | Кнопка с двумя состояниями — нажата и отжата | [toggle.md](https://b24-ui.bx-shef.by/raw/docs/components/toggle.md) |
| `B24ToggleGroup` | Набор кнопок с одним или несколькими нажатыми | [toggle-group.md](https://b24-ui.bx-shef.by/raw/docs/components/toggle-group.md) |
| `B24Calendar` | Календарь дат (одна дата, диапазон, несколько) | [calendar.md](https://b24-ui.bx-shef.by/raw/docs/components/calendar.md) |
| `B24Collapsible` | Анимированное разворачивание и сворачивание | [collapsible.md](https://b24-ui.bx-shef.by/raw/docs/components/collapsible.md) |
| `B24Carousel` | Карусель на Embla: `items` и слот по умолчанию, стрелки `arrows`, точки `dots`, `orientation`, плагины `autoplay`, `auto-scroll`, `auto-height`, `class-names`, `fade`, `wheel-gestures`; событие `select`, `emblaApi` через ref | [carousel.md](https://b24-ui.bx-shef.by/raw/docs/components/carousel.md) |
| `B24FieldGroup` | Горизонтальная группа полей формы | [field-group.md](https://b24-ui.bx-shef.by/raw/docs/components/field-group.md) |
| `B24Empty` | Заглушка пустого состояния с иконкой, заголовком и действиями | [empty.md](https://b24-ui.bx-shef.by/raw/docs/components/empty.md) |
| `B24Error` | Вывод ошибки с действием «повторить» | [error.md](https://b24-ui.bx-shef.by/raw/docs/components/error.md) |
| `B24ScrollArea` | Прокручиваемая область с собственной полосой прокрутки | [scroll-area.md](https://b24-ui.bx-shef.by/raw/docs/components/scroll-area.md) |
| `B24Timeline` | Хронология событий и активности | [timeline.md](https://b24-ui.bx-shef.by/raw/docs/components/timeline.md) |
| `B24User` | Пользователь — аватар, имя и описание | [user.md](https://b24-ui.bx-shef.by/raw/docs/components/user.md) |
| `B24Theme` | Переопределение классов `b24ui` и значений пропсов для поддерева | [theme.md](https://b24-ui.bx-shef.by/raw/docs/components/theme.md) |
| `B24Advice` | Пара строк текста рядом с аватаром | [advice.md](https://b24-ui.bx-shef.by/raw/docs/components/advice.md) |
| `B24Countdown` | Таймер обратного отсчёта с управлением запуском, паузой и отменой | [countdown.md](https://b24-ui.bx-shef.by/raw/docs/components/countdown.md) |
| `B24LocaleSelect` | Список для переключения локали приложения | [locale-select.md](https://b24-ui.bx-shef.by/raw/docs/components/locale-select.md) |

## Формы

| Компонент | Назначение | Документация |
|---|---|---|
| `B24Input` | Поле ввода — текст, email, пароль, поиск | [input.md](https://b24-ui.bx-shef.by/raw/docs/components/input.md) |
| `B24Textarea` | Многострочный текст с автоподбором высоты | [textarea.md](https://b24-ui.bx-shef.by/raw/docs/components/textarea.md) |
| `B24EntitySelector` | Асинхронный выбор связанных объектов для условия фильтра | [entity-selector.md](https://b24-ui.bx-shef.by/raw/docs/components/entity-selector.md) |
| `B24FilterPanel` | Поиск и применение условий | [filter-panel.md](https://b24-ui.bx-shef.by/raw/docs/components/filter-panel.md) |
| `B24FilterTrigger` | Строка поиска с чипами | [filter-trigger.md](https://b24-ui.bx-shef.by/raw/docs/components/filter-trigger.md) |
| `B24PresetList` | Выбор и редактирование шаблонов фильтра | [preset-list.md](https://b24-ui.bx-shef.by/raw/docs/components/preset-list.md) |
| `B24FilterField` | Редактор оператора и значения одного условия фильтра | [filter-field.md](https://b24-ui.bx-shef.by/raw/docs/components/filter-field.md) |
| `B24Select` | Выпадающий список, похожий на нативный, для небольших списков | [select.md](https://b24-ui.bx-shef.by/raw/docs/components/select.md) |
| `B24SelectMenu` | Богатый выпадающий список с поиском, множественным выбором и группами | [select-menu.md](https://b24-ui.bx-shef.by/raw/docs/components/select-menu.md) |
| `B24InputMenu` | Автодополнение / combobox | [input-menu.md](https://b24-ui.bx-shef.by/raw/docs/components/input-menu.md) |
| `B24InputNumber` | Числовое поле с кнопками +/− | [input-number.md](https://b24-ui.bx-shef.by/raw/docs/components/input-number.md) |
| `B24InputDate` | Выбор даты с календарём | [input-date.md](https://b24-ui.bx-shef.by/raw/docs/components/input-date.md) |
| `B24InputTime` | Выбор времени (12/24 ч) | [input-time.md](https://b24-ui.bx-shef.by/raw/docs/components/input-time.md) |
| `B24DateTimePicker` | Выбор даты и времени — календарь, затем сетка часов и минут | [date-time-picker.md](https://b24-ui.bx-shef.by/raw/docs/components/date-time-picker.md) |
| `B24InputTags` | Ввод тегов в виде чипов | [input-tags.md](https://b24-ui.bx-shef.by/raw/docs/components/input-tags.md) |
| `B24InputRating` | Ввод оценки звёздами или иконками | [input-rating.md](https://b24-ui.bx-shef.by/raw/docs/components/input-rating.md) |
| `B24Listbox` | Список для одиночного и множественного выбора, всегда развёрнут | [listbox.md](https://b24-ui.bx-shef.by/raw/docs/components/listbox.md) |
| `B24PinInput` | Ввод кода подтверждения | [pin-input.md](https://b24-ui.bx-shef.by/raw/docs/components/pin-input.md) |
| `B24Checkbox` | Один булев чекбокс | [checkbox.md](https://b24-ui.bx-shef.by/raw/docs/components/checkbox.md) |
| `B24CheckboxGroup` | Несколько чекбоксов | [checkbox-group.md](https://b24-ui.bx-shef.by/raw/docs/components/checkbox-group.md) |
| `B24RadioGroup` | Группа переключателей (radio) | [radio-group.md](https://b24-ui.bx-shef.by/raw/docs/components/radio-group.md) |
| `B24Switch` | Переключатель | [switch.md](https://b24-ui.bx-shef.by/raw/docs/components/switch.md) |
| `B24Range` | Ползунок диапазона | [range.md](https://b24-ui.bx-shef.by/raw/docs/components/range.md) |
| `B24ColorPicker` | Выбор цвета (hex/rgb/hsl) | [color-picker.md](https://b24-ui.bx-shef.by/raw/docs/components/color-picker.md) |
| `B24FileUpload` | Загрузка файлов (кнопка или область перетаскивания) | [file-upload.md](https://b24-ui.bx-shef.by/raw/docs/components/file-upload.md) |
| `B24Form` | Обёртка валидации по Standard Schema | [form.md](https://b24-ui.bx-shef.by/raw/docs/components/form.md) |
| `B24FormField` | Обёртка поля с подписью, подсказкой и ошибками | [form-field.md](https://b24-ui.bx-shef.by/raw/docs/components/form-field.md) |

## Оверлеи

| Компонент | Назначение | Документация |
|---|---|---|
| `B24Modal` | Подтверждения и формы. До 768 CSS px — нижняя шторка | [modal.md](https://b24-ui.bx-shef.by/raw/docs/components/modal.md) |
| `B24PromoModal` | Сообщение с анимированным знаком и кнопками. На телефоне и в мобильном приложении — шторка | [promo-modal.md](https://b24-ui.bx-shef.by/raw/docs/components/promo-modal.md) |
| `B24Slideover` | Подробности и редактирование. До 768 CSS px — расширенная нижняя шторка | [slideover.md](https://b24-ui.bx-shef.by/raw/docs/components/slideover.md) |
| `B24Drawer` | Шторка с жестом перетаскивания на любой ширине | [drawer.md](https://b24-ui.bx-shef.by/raw/docs/components/drawer.md) |
| `B24Popover` | Контекстное всплывающее окно, привязанное к триггеру | [popover.md](https://b24-ui.bx-shef.by/raw/docs/components/popover.md) |
| `B24Tooltip` | Подсказка при наведении или фокусе (неинтерактивная) | [tooltip.md](https://b24-ui.bx-shef.by/raw/docs/components/tooltip.md) |
| `B24ContextMenu` | Меню по правому клику | [context-menu.md](https://b24-ui.bx-shef.by/raw/docs/components/context-menu.md) |
| `B24CommandPalette` | Поиск и навигация с клавиатуры (Cmd+K) | [command-palette.md](https://b24-ui.bx-shef.by/raw/docs/components/command-palette.md) |

## Навигация

| Компонент | Назначение | Документация |
|---|---|---|
| `B24Sidebar` | Отдельное боковое меню с шапкой, телом и подвалом | [sidebar.md](https://b24-ui.bx-shef.by/raw/docs/components/sidebar.md) |
| `B24NavigationMenu` | Основная навигация — горизонтальная или вертикальная | [navigation-menu.md](https://b24-ui.bx-shef.by/raw/docs/components/navigation-menu.md) |
| `B24Tabs` | Переключатель вкладок внутри страницы | [tabs.md](https://b24-ui.bx-shef.by/raw/docs/components/tabs.md) |
| `B24DropdownMenu` | Меню действий у триггера | [dropdown-menu.md](https://b24-ui.bx-shef.by/raw/docs/components/dropdown-menu.md) |
| `B24Pagination` | Постраничная навигация | [pagination.md](https://b24-ui.bx-shef.by/raw/docs/components/pagination.md) |
| `B24Stepper` | Многошаговый мастер | [stepper.md](https://b24-ui.bx-shef.by/raw/docs/components/stepper.md) |
| `B24Accordion` | Сворачиваемые разделы | [accordion.md](https://b24-ui.bx-shef.by/raw/docs/components/accordion.md) |
| `B24Breadcrumb` | Хлебные крошки с путём до текущей страницы | [breadcrumb.md](https://b24-ui.bx-shef.by/raw/docs/components/breadcrumb.md) |

## Данные

| Компонент | Назначение | Документация |
|---|---|---|
| `B24DatasetSelector` | Выбор источника таблицы с проверкой совместимости полей перед переходом | [dataset-selector.md](https://b24-ui.bx-shef.by/raw/docs/components/dataset-selector.md) |
| `B24FieldCatalogDialog` | Выбор полей фильтра или столбцов таблицы по схеме и правам доступа | [field-catalog-dialog.md](https://b24-ui.bx-shef.by/raw/docs/components/field-catalog-dialog.md) |
| `B24Table` | Таблица данных (TanStack Table) с сортировкой, выбором, закреплением | [table.md](https://b24-ui.bx-shef.by/raw/docs/components/table.md) |
| `B24Chart` | Линейные, площадные, столбчатые и кольцевые графики (TanStack Charts, необязательный peer `@tanstack/charts`); `colors` необязателен — палитра темы `--b24ui-chart-1…6`, своя — этими переменными с веткой `.dark` | [chart.md](https://b24-ui.bx-shef.by/raw/docs/components/chart.md) |
| `B24TableWrapper` | Обёртка, оформляющая обычный HTML `<table>` | [table-wrapper.md](https://b24-ui.bx-shef.by/raw/docs/components/table-wrapper.md) |
| `B24DescriptionList` | Список «ключ — значение»: строка таблицы, превращённая в отдельный блок | [description-list.md](https://b24-ui.bx-shef.by/raw/docs/components/description-list.md) |
| `B24Tree` | Дерево вложенных элементов (Reka UI Tree): отделы, папки, разделы каталога; выбор (`v-model`, `multiple`), раскрытие (`v-model:expanded`), плоский список и виртуализация (`nested`, `virtualize`) | [tree.md](https://b24-ui.bx-shef.by/raw/docs/components/tree.md) |

## Дашборд

| Компонент | Назначение | Документация |
|---|---|---|
| `B24DashboardGroup` | Корневая обёртка дашборда | [dashboard-group.md](https://b24-ui.bx-shef.by/raw/docs/components/dashboard-group.md) |
| `B24DashboardSidebar` | Боковое меню с изменяемым размером и сворачиванием | [dashboard-sidebar.md](https://b24-ui.bx-shef.by/raw/docs/components/dashboard-sidebar.md) |
| `B24DashboardPanel` | Панель содержимого с шапкой, телом и подвалом | [dashboard-panel.md](https://b24-ui.bx-shef.by/raw/docs/components/dashboard-panel.md) |
| `B24DashboardNavbar` | Полоса заголовка панели | [dashboard-navbar.md](https://b24-ui.bx-shef.by/raw/docs/components/dashboard-navbar.md) |
| `B24DashboardToolbar` | Панель фильтров и действий под navbar | [dashboard-toolbar.md](https://b24-ui.bx-shef.by/raw/docs/components/dashboard-toolbar.md) |
| `B24DashboardResizeHandle` | Ручка изменения размера между панелями | [dashboard-resize-handle.md](https://b24-ui.bx-shef.by/raw/docs/components/dashboard-resize-handle.md) |
| `B24DashboardSidebarToggle` | Кнопка-переключатель бокового меню на мобильных | [dashboard-sidebar-toggle.md](https://b24-ui.bx-shef.by/raw/docs/components/dashboard-sidebar-toggle.md) |
| `B24DashboardSearchButton` | Кнопка поиска для бокового меню | [dashboard-search-button.md](https://b24-ui.bx-shef.by/raw/docs/components/dashboard-search-button.md) |
| `B24DashboardSearch` | Оверлей поиска уровня дашборда | [dashboard-search.md](https://b24-ui.bx-shef.by/raw/docs/components/dashboard-search.md) |
| `B24DashboardSidebarCollapse` | Кнопка сворачивания бокового меню | [dashboard-sidebar-collapse.md](https://b24-ui.bx-shef.by/raw/docs/components/dashboard-sidebar-collapse.md) |

## Page (маркетинг)

| Компонент | Назначение | Документация |
|---|---|---|
| `B24Page` | Многоколоночная раскладка с левым и правым боковыми блоками | [page.md](https://b24-ui.bx-shef.by/raw/docs/components/page.md) |
| `B24PageSection` | Раздел с сеткой преимуществ | [page-section.md](https://b24-ui.bx-shef.by/raw/docs/components/page-section.md) |
| `B24PageHeader` | Заголовок и описание страницы | [page-header.md](https://b24-ui.bx-shef.by/raw/docs/components/page-header.md) |
| `B24PageHero` | Первый экран: надзаголовок, крупный заголовок `h1`, описание и кнопки `xl`; по центру или рядом с иллюстрацией (`orientation`, `reverse`) | [page-hero.md](https://b24-ui.bx-shef.by/raw/docs/components/page-hero.md) |
| `B24PageCTA` | Блок призыва к действию: заголовок `h2`, пояснение и кнопки `lg`; поверхность air (`variant`, по умолчанию `outline`), рядом с иллюстрацией (`orientation`, `reverse`) | [page-cta.md](https://b24-ui.bx-shef.by/raw/docs/components/page-cta.md) |
| `B24PricingPlan` | Тариф: название, бейдж, цена со скидкой и периодом оплаты, состав (значок `success`), кнопка покупки `air-primary` `lg`, слоган и условия; поверхность air (`variant`, по умолчанию `outline`), `orientation`, `highlight`, `scale` | [pricing-plan.md](https://b24-ui.bx-shef.by/raw/docs/components/pricing-plan.md) |
| `B24PricingPlans` | Сетка тарифов из `plans` или слота; число колонок — по числу тарифов, `orientation`, `compact`, `scale` | [pricing-plans.md](https://b24-ui.bx-shef.by/raw/docs/components/pricing-plans.md) |
| `B24PricingTable` | Таблица сравнения тарифов: тарифы `tiers` в шапке, возможности `sections` по разделам (`true`/`false` — значки, строка и число — текстом), на узком экране — карточки; `highlight` у тарифа, именные слоты по `id` | [pricing-table.md](https://b24-ui.bx-shef.by/raw/docs/components/pricing-table.md) |
| `B24AuthForm` | Форма входа, регистрации или сброса пароля на `B24Form`: поля по `fields` (`email`, `password` с кнопкой показа, `checkbox`, `select`, `otp`), кнопки сервисов `providers`, разделитель, кнопка отправки `submit`; состояние внутри (`formRef`, `state`) | [auth-form.md](https://b24-ui.bx-shef.by/raw/docs/components/auth-form.md) |
| `B24PageBody` | Основная область содержимого | [page-body.md](https://b24-ui.bx-shef.by/raw/docs/components/page-body.md) |
| `B24PageGrid` | Раскладка карточек сеткой | [page-grid.md](https://b24-ui.bx-shef.by/raw/docs/components/page-grid.md) |
| `B24PageColumns` | Многоколоночная раскладка | [page-columns.md](https://b24-ui.bx-shef.by/raw/docs/components/page-columns.md) |
| `B24PageCard` | Карточка содержимого для сеток | [page-card.md](https://b24-ui.bx-shef.by/raw/docs/components/page-card.md) |
| `B24PageCardGroup` | Выбор из сетки карточек — одиночный или множественный выбор вариантов с иконкой, заголовком и описанием, с необязательными разделами по категориям, тенью при наведении, размерами sm/md/lg | [page-card-group.md](https://b24-ui.bx-shef.by/raw/docs/components/page-card-group.md) |
| `B24PageAnchors` | Якорные ссылки страницы: иконка в рамке и подпись, текущая выделена, у ссылки в новой вкладке — значок; обычно в `B24PageAside` над навигацией | [page-anchors.md](https://b24-ui.bx-shef.by/raw/docs/components/page-anchors.md) |
| `B24PageAside` | Обёртка липкой боковой колонки | [page-aside.md](https://b24-ui.bx-shef.by/raw/docs/components/page-aside.md) |
| `B24PageLinks` | Ссылки на связанные ресурсы | [page-links.md](https://b24-ui.bx-shef.by/raw/docs/components/page-links.md) |
| `B24PageList` | Раскладка списком для элементов страницы | [page-list.md](https://b24-ui.bx-shef.by/raw/docs/components/page-list.md) |
| `B24PageLogos` | Ряд логотипов: `items` (имя иконки или `{ src, alt }` для картинки) или слот, заголовок `h2`, бегущая строка `marquee` (`true` или пропсы `Marquee`) | [page-logos.md](https://b24-ui.bx-shef.by/raw/docs/components/page-logos.md) |
| `B24PageFeature` | Одно преимущество — иконка, заголовок и описание | [page-feature.md](https://b24-ui.bx-shef.by/raw/docs/components/page-feature.md) |
| `B24BlogPost` | Статья блога `<article>`: картинка, дата и метка, заголовок `h2`, анонс, авторы (`User` или `AvatarGroup`); вся карточка — ссылка при `to`; `variant` `outline`/`soft`/`subtle`/`ghost`/`naked`, `orientation` | [blog-post.md](https://b24-ui.bx-shef.by/raw/docs/components/blog-post.md) |
| `B24BlogPosts` | Статьи блога сеткой (`horizontal`) или списком (`vertical`) — из `posts` или слота | [blog-posts.md](https://b24-ui.bx-shef.by/raw/docs/components/blog-posts.md) |
| `B24ChangelogVersion` | Запись журнала изменений `<article>`: метка версии, дата, заголовок `h2`, описание, картинка, авторы, слоты `body`/`actions`; точка и дата слева (`indicator`), ссылка на заголовке и картинке при `to` | [changelog-version.md](https://b24-ui.bx-shef.by/raw/docs/components/changelog-version.md) |
| `B24ChangelogVersions` | Журнал изменений шкалой времени из `versions` или слота; полоса слева следит за прокруткой (`indicator`, `indicatorMotion` на CSS Scroll Timeline) | [changelog-versions.md](https://b24-ui.bx-shef.by/raw/docs/components/changelog-versions.md) |

## Prose — базовая типографика

Стандартные элементы Markdown, которые подставляют Comark/Content/MDC. Префикс `::` не нужен — они соответствуют синтаксису markdown напрямую (`# Heading` → `ProseH1`, `**bold**` → `ProseStrong` и т. д.).

| Компонент | Что отрисовывает | Особенности |
|---|---|---|
| `H1` `H2` `H3` `H4` `H5` `H6` | Заголовки | У H1–H3 есть якорные ссылки и записи в оглавлении |
| `P` | Абзац | |
| `A` | Ссылка | Внешним ссылкам добавляются target и rel |
| `Strong` | Жирный | |
| `Em` | Курсив | |
| `Blockquote` | Цитата | |
| `Hr` | Горизонтальная линия | |
| `Ul` `Ol` `Li` | Списки | Вложенные и смешанные списки |
| `Table` `Thead` `Tbody` `Tr` `Th` `Td` | Таблицы | |
| `Img` | Изображение | Увеличение по клику (отключается `:zoom="false"`), поддержка `@nuxt/image` |
| `Pre` | Блок кода | Кнопка копирования, имя файла и иконка, подсветка строк (`{2,4-6}`), diff |
| `Code` | Код в строке | Пропсы `color` и `lang` |

## Prose — функциональные компоненты

Prose-компоненты, специфичные для Bitrix24 UI. В markdown-файлах они используются **без префикса `Prose`** (например, `::callout`, `::steps`). В Vue на них ссылаются как `ProseCallout`, `ProseSteps` и т. д. Comark подставляет их автоматически, когда установлен `@bxshefby/b24ui-nuxt`.

Bitrix24 UI также регистрирует краткие псевдонимы для `Callout`: `::note`, `::tip`, `::warning`, `::caution` (с готовыми `color` и `icon`).

| Компонент | Назначение |
|---|---|
| `Callout` | Выделенная заметка, предупреждение или совет (`color`, `iconName`, `to`) |
| `Badge` | Бейдж или тег в строке |
| `Kbd` | Клавиша |
| `Icon` | Иконка набора `bx24` в тексте (`:icon{name="i-bx24-…"}`) |
| `Prompt` | Блок приглашения терминала |
| `Card` `CardGroup` | Карточка содержимого и сетка карточек |
| `Steps` | Нумерованный список шагов (пропс `level` задаёт уровень заголовков) |
| `Tabs` `TabsItem` | Содержимое во вкладках (`sync` — синхронизация через localStorage, `hash` — прокрутка при смене) |
| `Accordion` `AccordionItem` | Сворачиваемые разделы аккордеона |
| `Collapsible` | Один сворачиваемый раздел |
| `Field` `FieldGroup` | Отображение поля формы |
| `CodeGroup` | Блоки кода во вкладках |
| `CodeCollapse` | Сворачиваемый блок кода |
| `CodeIcon` | Иконка типа файла в заголовках кода |
| `CodePreview` | Код и живой предпросмотр рядом |
| `CodeTree` | Дерево файлов проекта рядом с кодом выбранного файла (`default-value`, `expand-all`) |
| `Script` | Вставка скрипта |

## Контент (Nuxt Content)

| Компонент | Назначение | Документация |
|---|---|---|
| `B24ContentNavigation` | Навигация по страницам в виде аккордеона: разделы и вложенные ссылки из `queryCollectionNavigation`, подсветка активной ссылки (`highlight`), варианты `pill` и `link` | [content-navigation.md](https://b24-ui.bx-shef.by/raw/docs/components/content-navigation.md) |
| `B24ContentToc` | Оглавление | [content-toc.md](https://b24-ui.bx-shef.by/raw/docs/components/content-toc.md) |
| `B24ContentSurround` | Переходы к предыдущей и следующей странице | [content-surround.md](https://b24-ui.bx-shef.by/raw/docs/components/content-surround.md) |
| `B24ContentSearch` | Командная палитра поиска | [content-search.md](https://b24-ui.bx-shef.by/raw/docs/components/content-search.md) |
| `B24ContentSearchButton` | Кнопка вызова поиска по содержимому | [content-search-button.md](https://b24-ui.bx-shef.by/raw/docs/components/content-search-button.md) |

## Чат (AI)

| Компонент | Назначение | Документация |
|---|---|---|
| `B24ChatAttachment` | Файл, прикреплённый к запросу или сообщению | [chat-attachment.md](https://b24-ui.bx-shef.by/raw/docs/components/chat-attachment.md) |
| `B24ChatMessages` | Прокручиваемый список сообщений | [chat-messages.md](https://b24-ui.bx-shef.by/raw/docs/components/chat-messages.md) |
| `B24ChatMessage` | Отдельное сообщение | [chat-message.md](https://b24-ui.bx-shef.by/raw/docs/components/chat-message.md) |
| `B24CopyBlock` | Блок кода с копированием | [copy-block.md](https://b24-ui.bx-shef.by/raw/docs/components/copy-block.md) |
| `B24CopyButton` | Копирование текущего текста | [copy-button.md](https://b24-ui.bx-shef.by/raw/docs/components/copy-button.md) |
| `B24ChatFindBar` | Поиск по тексту открытой переписки | [chat-find-bar.md](https://b24-ui.bx-shef.by/raw/docs/components/chat-find-bar.md) |
| `B24ChatApproval` | Подтверждение действий и результаты по шагам | [chat-approval.md](https://b24-ui.bx-shef.by/raw/docs/components/chat-approval.md) |
| `B24ChatAsk` | Уточняющие вопросы в чате, выбор вариантов и срок ответа | [chat-ask.md](https://b24-ui.bx-shef.by/raw/docs/components/chat-ask.md) |
| `B24ChatPending` | Ожидание первого фрагмента ответа с таймером и остановкой | [chat-pending.md](https://b24-ui.bx-shef.by/raw/docs/components/chat-pending.md) |
| `B24ChatTurn` | Ход ответа с раскрываемыми шагами и частичным результатом | [chat-turn.md](https://b24-ui.bx-shef.by/raw/docs/components/chat-turn.md) |
| `B24ChatReasoning` | Сворачиваемый блок рассуждений AI | [chat-reasoning.md](https://b24-ui.bx-shef.by/raw/docs/components/chat-reasoning.md) |
| `B24ChatTool` | Статус вызова инструмента | [chat-tool.md](https://b24-ui.bx-shef.by/raw/docs/components/chat-tool.md) |
| `B24ChatShimmer` | Анимация потокового текста | [chat-shimmer.md](https://b24-ui.bx-shef.by/raw/docs/components/chat-shimmer.md) |
| `B24ChatPrompt` | Расширенное многострочное поле для запросов | [chat-prompt.md](https://b24-ui.bx-shef.by/raw/docs/components/chat-prompt.md) |
| `B24ChatPromptSubmit` | Кнопка отправки со статусом | [chat-prompt-submit.md](https://b24-ui.bx-shef.by/raw/docs/components/chat-prompt-submit.md) |
| `B24ChatPalette` | Раскладка чата для оверлеев | [chat-palette.md](https://b24-ui.bx-shef.by/raw/docs/components/chat-palette.md) |

## Редактор

| Компонент | Назначение | Документация |
|---|---|---|
| `B24Editor` | Редактор форматированного текста (JSON/HTML/Markdown) | [editor.md](https://b24-ui.bx-shef.by/raw/docs/components/editor.md) |
| `B24EditorToolbar` | Панель инструментов (фиксированная/всплывающая/плавающая) | [editor-toolbar.md](https://b24-ui.bx-shef.by/raw/docs/components/editor-toolbar.md) |
| `B24EditorDragHandle` | Перетаскивание блоков | [editor-drag-handle.md](https://b24-ui.bx-shef.by/raw/docs/components/editor-drag-handle.md) |
| `B24EditorSuggestionMenu` | Меню слэш-команд | [editor-suggestion-menu.md](https://b24-ui.bx-shef.by/raw/docs/components/editor-suggestion-menu.md) |
| `B24EditorMentionMenu` | Меню упоминаний через @ | [editor-mention-menu.md](https://b24-ui.bx-shef.by/raw/docs/components/editor-mention-menu.md) |
| `B24EditorEmojiMenu` | Выбор эмодзи | [editor-emoji-menu.md](https://b24-ui.bx-shef.by/raw/docs/components/editor-emoji-menu.md) |

## Цветовая схема

| Компонент | Назначение | Документация |
|---|---|---|
| `B24ColorModeButton` | Кнопка-переключатель (светлая/тёмная) | [color-mode-button.md](https://b24-ui.bx-shef.by/raw/docs/components/color-mode-button.md) |
| `B24ColorModeSwitch` | Переключатель (светлая/тёмная) | [color-mode-switch.md](https://b24-ui.bx-shef.by/raw/docs/components/color-mode-switch.md) |
| `B24ColorModeSelect` | Выпадающий список (светлая/тёмная/системная) | [color-mode-select.md](https://b24-ui.bx-shef.by/raw/docs/components/color-mode-select.md) |
| `B24ColorModeTabs` | Три вкладки выбора темы | [color-mode-tabs.md](https://b24-ui.bx-shef.by/raw/docs/components/color-mode-tabs.md) |
| `B24ColorModeAvatar` | Аватар, меняющийся вместе с цветовой схемой | [color-mode-avatar.md](https://b24-ui.bx-shef.by/raw/docs/components/color-mode-avatar.md) |
| `B24ColorModeImage` | Изображение, меняющееся вместе с цветовой схемой | [color-mode-image.md](https://b24-ui.bx-shef.by/raw/docs/components/color-mode-image.md) |
