# Quality Matrix

[Карта](project-map.md) · [API](component-registry.md) · [Сценарии](ux-patterns.md) · [Помощник](play-ai.md)

## Как читать результаты

Срез #562, 21 декабря 2026. У каждой из 209 строк есть ссылка на исходник и на тест. Прямой файл относится к самому компоненту, общий файл проверяет его в составе сценария. Например, ContextMenuContent и DropdownMenuContent проверяются через родительские меню, Toaster через Toast, OverlayProvider через App. LibraryComposition проверяет, среди прочего, семантику Prose, регистрацию и снятие плагинов редактора, локаль и слоты старой раскладки.

- **В Play** — число ссылок на странице, включая повторные. Всего 144 страницы с учётом обзора Chat без отдельного компонента. Из 1 303 блоков 1 262 содержат ссылку. Уникальных ссылок 1 231, повторных 31.
- **Вне Play** — блоки с отметкой недоступности однофайлового примера. Всего 41. Прочерк означает отсутствие собственной страницы в каталоге components, включая типографику с отдельным разделом. Ноль означает, что страница проверена и таких блоков нет.
- **Проверки Vue и Nuxt** — исходные 158 файлов дали 8 708 успешных проверок. В Form.spec.ts отключены touchedFields, dirtyFields, blurredFields (6 пропусков на два окружения). Для дополнений LibraryComposition — 56 тестов на окружение. Состав проверок различается от семантики и снимков DOM до событий, клавиатуры и смены состояния.
- [Тест каталога Play](../test/utils/play-catalog.spec.ts) проходит создание и правку тега на упрощённом API. Это проверяет компиляцию, без гарантии монтирования узла без обязательных данных. Три служебных тега исключены из реальной генерации. [Тест маршрута](../test/utils/docs-chat-route.spec.ts) проверяет контекст провайдера на подменённых ответах. Реальные диалоги оцениваются выборочно.

## Браузер и исходники

- На сайте проверены все 15 примеров Form с действиями. Среди проверок — ошибочная и повторная отправка, переход фокуса, очистка, добавление и удаление вложенной записи, отмена и открытие календаря.
- Для 41 блока без ссылки Play проверка выполнена на странице документации. У 40 обнаружено содержимое в контейнере примера, у ContentSearch — встроенный iframe. Это подтверждает размещение примера, без проверки работы приложения внутри iframe.
- При разборе 1 231 разных App.vue через describeExample все дали описание, неизвестных тегов B24 и Prose не найдено. Для Toast изучены все 20 исходных блоков. Обращение через useToast объясняет, почему выбор справки только по тегам терял уведомление.

## Воспроизведение

Из корня после подготовки проекта. Нужны браузер Playwright и собранные метаданные из текущей версии документации. Для другого стенда задай PLAYGROUND_SITE. Запускай полный каталог без шардов с новым путём отчёта. Запускай генератор только после успешного завершения проверок.

```sh
pnpm exec vitest run test/components
pnpm exec vitest run test/utils/play-catalog.spec.ts test/utils/docs-chat-route.spec.ts test/utils/play-air.spec.ts
PLAYGROUND_REPORT=/tmp/play-coverage.json node test/smoke/playground-catalog.mjs
node scripts/library-quality.mjs /tmp/play-coverage.json
```

Отчёт содержит счётчики страниц. Тест проходит ленивые вкладки, проверяет уникальные ссылки, загрузку App.vue в редактор, монтирование и отсутствие сообщения об ошибке. Сценарии [UX Patterns](ux-patterns.md) проверяются отдельно. При изменении каталога пересчитай сводку над таблицей и сохрани оставшиеся ограничения.

<!-- generated -->

| Компонент | Тест | В Play | Вне Play |
|---|---|---:|---:|
| [B24Accordion](../src/runtime/components/Accordion.vue) | [Accordion](../test/components/Accordion.spec.ts) | 13 | 0 |
| [B24Advice](../src/runtime/components/Advice.vue) | [Advice](../test/components/Advice.spec.ts) | 5 | 0 |
| [B24Alert](../src/runtime/components/Alert.vue) | [Alert](../test/components/Alert.spec.ts) | 11 | 0 |
| [B24App](../src/runtime/components/App.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 0 | 0 |
| [B24AuthForm](../src/runtime/components/AuthForm.vue) | [AuthForm](../test/components/AuthForm.spec.ts) | 10 | 0 |
| [B24Avatar](../src/runtime/components/Avatar.vue) | [Avatar](../test/components/Avatar.spec.ts) | 10 | 0 |
| [B24AvatarGroup](../src/runtime/components/AvatarGroup.vue) | [AvatarGroup](../test/components/AvatarGroup.spec.ts) | 8 | 0 |
| [B24Badge](../src/runtime/components/Badge.vue) | [Badge](../test/components/Badge.spec.ts) | 9 | 0 |
| [B24Banner](../src/runtime/components/Banner.vue) | [Banner](../test/components/Banner.spec.ts) | 7 | 0 |
| [B24BarList](../src/runtime/components/BarList.vue) | [BarList](../test/components/BarList.spec.ts) | 1 | 0 |
| [B24BlogPost](../src/runtime/components/BlogPost.vue) | [BlogPost](../test/components/BlogPost.spec.ts) | 11 | 0 |
| [B24BlogPosts](../src/runtime/components/BlogPosts.vue) | [BlogPosts](../test/components/BlogPosts.spec.ts) | 2 | 0 |
| [B24Breadcrumb](../src/runtime/components/Breadcrumb.vue) | [Breadcrumb](../test/components/Breadcrumb.spec.ts) | 6 | 0 |
| [B24Button](../src/runtime/components/Button.vue) | [Button](../test/components/Button.spec.ts) | 20 | 0 |
| [B24Calendar](../src/runtime/components/Calendar.vue) | [Calendar](../test/components/Calendar.spec.ts) | 30 | 0 |
| [B24Card](../src/runtime/components/Card.vue) | [Card](../test/components/Card.spec.ts) | 7 | 0 |
| [B24Carousel](../src/runtime/components/Carousel.vue) | [Carousel](../test/components/Carousel.spec.ts) | 16 | 0 |
| [B24ChangelogVersion](../src/runtime/components/ChangelogVersion.vue) | [ChangelogVersion](../test/components/ChangelogVersion.spec.ts) | 9 | 0 |
| [B24ChangelogVersions](../src/runtime/components/ChangelogVersions.vue) | [ChangelogVersions](../test/components/ChangelogVersions.spec.ts) | 4 | 0 |
| [B24Chart](../src/runtime/components/Chart.vue) | [Chart](../test/components/Chart.spec.ts) | 17 | 0 |
| [B24ChatAttachment](../src/runtime/components/ChatAttachment.vue) | [ChatAttachment](../test/components/ChatAttachment.spec.ts) | 9 | 0 |
| [B24ChatMessage](../src/runtime/components/ChatMessage.vue) | [ChatMessage](../test/components/ChatMessage.spec.ts) | 8 | 0 |
| [B24ChatMessages](../src/runtime/components/ChatMessages.vue) | [ChatMessages](../test/components/ChatMessages.spec.ts) | 8 | 0 |
| [B24ChatPalette](../src/runtime/components/ChatPalette.vue) | [ChatPalette](../test/components/ChatPalette.spec.ts) | 2 | 0 |
| [B24ChatPrompt](../src/runtime/components/ChatPrompt.vue) | [ChatPrompt](../test/components/ChatPrompt.spec.ts) | 4 | 0 |
| [B24ChatPromptSubmit](../src/runtime/components/ChatPromptSubmit.vue) | [ChatPromptSubmit](../test/components/ChatPromptSubmit.spec.ts) | 4 | 0 |
| [B24ChatReasoning](../src/runtime/components/ChatReasoning.vue) | [ChatReasoning](../test/components/ChatReasoning.spec.ts) | 7 | 0 |
| [B24ChatShimmer](../src/runtime/components/ChatShimmer.vue) | [ChatShimmer](../test/components/ChatShimmer.spec.ts) | 3 | 0 |
| [B24ChatTool](../src/runtime/components/ChatTool.vue) | [ChatTool](../test/components/ChatTool.spec.ts) | 15 | 0 |
| [B24Checkbox](../src/runtime/components/Checkbox.vue) | [Checkbox](../test/components/Checkbox.spec.ts) | 11 | 0 |
| [B24CheckboxGroup](../src/runtime/components/CheckboxGroup.vue) | [CheckboxGroup](../test/components/CheckboxGroup.spec.ts) | 14 | 0 |
| [B24Chip](../src/runtime/components/Chip.vue) | [Chip](../test/components/Chip.spec.ts) | 11 | 0 |
| [B24Collapsible](../src/runtime/components/Collapsible.vue) | [Collapsible](../test/components/Collapsible.spec.ts) | 5 | 0 |
| [B24ColorModeAvatar](../src/runtime/components/color-mode/ColorModeAvatar.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 1 | 0 |
| [B24ColorModeButton](../src/runtime/components/color-mode/ColorModeButton.vue) | [color-mode/ColorModeButton](../test/components/color-mode/ColorModeButton.spec.ts) | 1 | 0 |
| [B24ColorModeImage](../src/runtime/components/color-mode/ColorModeImage.vue) | [color-mode/ColorModeImage](../test/components/color-mode/ColorModeImage.spec.ts) | 1 | 0 |
| [B24ColorModeSelect](../src/runtime/components/color-mode/ColorModeSelect.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 1 | 0 |
| [B24ColorModeSwitch](../src/runtime/components/color-mode/ColorModeSwitch.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 1 | 0 |
| [B24ColorPicker](../src/runtime/components/ColorPicker.vue) | [ColorPicker](../test/components/ColorPicker.spec.ts) | 10 | 0 |
| [B24CommandPalette](../src/runtime/components/CommandPalette.vue) | [CommandPalette](../test/components/CommandPalette.spec.ts) | 24 | 5 |
| [B24Container](../src/runtime/components/Container.vue) | [Container](../test/components/Container.spec.ts) | 1 | 0 |
| [B24ContentNavigation](../src/runtime/components/content/ContentNavigation.vue) | [content/ContentNavigation](../test/components/content/ContentNavigation.spec.ts) | 6 | 0 |
| [B24ContentSearch](../src/runtime/components/content/ContentSearch.vue) | [content/ContentSearch](../test/components/content/ContentSearch.spec.ts) | 0 | 1 |
| [B24ContentSearchButton](../src/runtime/components/content/ContentSearchButton.vue) | [content/ContentSearchButton](../test/components/content/ContentSearchButton.spec.ts) | 4 | 0 |
| [B24ContentSurround](../src/runtime/components/content/ContentSurround.vue) | [content/ContentSurround](../test/components/content/ContentSurround.spec.ts) | 1 | 1 |
| [B24ContentToc](../src/runtime/components/content/ContentToc.vue) | [content/ContentToc](../test/components/content/ContentToc.spec.ts) | 1 | 1 |
| [B24ContextMenu](../src/runtime/components/ContextMenu.vue) | [ContextMenu](../test/components/ContextMenu.spec.ts) | 9 | 0 |
| [B24ContextMenuContent](../src/runtime/components/ContextMenuContent.vue) | [ContextMenu](../test/components/ContextMenu.spec.ts) | — | — |
| [B24Countdown](../src/runtime/components/Countdown.vue) | [Countdown](../test/components/Countdown.spec.ts) | 9 | 0 |
| [B24DashboardGroup](../src/runtime/components/DashboardGroup.vue) | [DashboardGroup](../test/components/DashboardGroup.spec.ts) | 0 | 0 |
| [B24DashboardNavbar](../src/runtime/components/DashboardNavbar.vue) | [DashboardNavbar](../test/components/DashboardNavbar.spec.ts) | 5 | 0 |
| [B24DashboardPanel](../src/runtime/components/DashboardPanel.vue) | [DashboardPanel](../test/components/DashboardPanel.spec.ts) | 3 | 0 |
| [B24DashboardResizeHandle](../src/runtime/components/DashboardResizeHandle.vue) | [DashboardResizeHandle](../test/components/DashboardResizeHandle.spec.ts) | 0 | 0 |
| [B24DashboardSearch](../src/runtime/components/DashboardSearch.vue) | [DashboardSearch](../test/components/DashboardSearch.spec.ts) | 0 | 0 |
| [B24DashboardSearchButton](../src/runtime/components/DashboardSearchButton.vue) | [DashboardSearchButton](../test/components/DashboardSearchButton.spec.ts) | 4 | 0 |
| [B24DashboardSidebar](../src/runtime/components/DashboardSidebar.vue) | [DashboardSidebar](../test/components/DashboardSidebar.spec.ts) | 12 | 0 |
| [B24DashboardSidebarCollapse](../src/runtime/components/DashboardSidebarCollapse.vue) | [DashboardSidebarCollapse](../test/components/DashboardSidebarCollapse.spec.ts) | 2 | 0 |
| [B24DashboardSidebarToggle](../src/runtime/components/DashboardSidebarToggle.vue) | [DashboardSidebarToggle](../test/components/DashboardSidebarToggle.spec.ts) | 2 | 0 |
| [B24DashboardToolbar](../src/runtime/components/DashboardToolbar.vue) | [DashboardToolbar](../test/components/DashboardToolbar.spec.ts) | 1 | 0 |
| [B24DateTimePicker](../src/runtime/components/DateTimePicker.vue) | [DateTimePicker](../test/components/DateTimePicker.spec.ts) | 7 | 0 |
| [B24DescriptionList](../src/runtime/components/DescriptionList.vue) | [DescriptionList](../test/components/DescriptionList.spec.ts) | 11 | 0 |
| [B24Drawer](../src/runtime/components/Drawer.vue) | [Drawer](../test/components/Drawer.spec.ts) | 16 | 1 |
| [B24DropdownMenu](../src/runtime/components/DropdownMenu.vue) | [DropdownMenu](../test/components/DropdownMenu.spec.ts) | 16 | 1 |
| [B24DropdownMenuContent](../src/runtime/components/DropdownMenuContent.vue) | [DropdownMenu](../test/components/DropdownMenu.spec.ts) | — | — |
| [B24Editor](../src/runtime/components/Editor.vue) | [Editor](../test/components/Editor.spec.ts) | 8 | 2 |
| [B24EditorDragHandle](../src/runtime/components/EditorDragHandle.vue) | [EditorDragHandle](../test/components/EditorDragHandle.spec.ts) | 3 | 0 |
| [B24EditorEmojiMenu](../src/runtime/components/EditorEmojiMenu.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 2 | 0 |
| [B24EditorMentionMenu](../src/runtime/components/EditorMentionMenu.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 2 | 1 |
| [B24EditorSuggestionMenu](../src/runtime/components/EditorSuggestionMenu.vue) | [EditorSuggestionMenu](../test/components/EditorSuggestionMenu.spec.ts) | 2 | 0 |
| [B24EditorToolbar](../src/runtime/components/EditorToolbar.vue) | [EditorToolbar](../test/components/EditorToolbar.spec.ts) | 4 | 1 |
| [B24Empty](../src/runtime/components/Empty.vue) | [Empty](../test/components/Empty.spec.ts) | 11 | 0 |
| [B24Error](../src/runtime/components/Error.vue) | [Error](../test/components/Error.spec.ts) | 7 | 0 |
| [B24FieldGroup](../src/runtime/components/FieldGroup.vue) | [FieldGroup](../test/components/FieldGroup.spec.ts) | 8 | 0 |
| [B24FileUpload](../src/runtime/components/FileUpload.vue) | [FileUpload](../test/components/FileUpload.spec.ts) | 20 | 0 |
| [B24Footer](../src/runtime/components/Footer.vue) | [Footer](../test/components/Footer.spec.ts) | 1 | 0 |
| [B24FooterColumns](../src/runtime/components/FooterColumns.vue) | [FooterColumns](../test/components/FooterColumns.spec.ts) | 1 | 0 |
| [B24Form](../src/runtime/components/Form.vue) | [Form](../test/components/Form.spec.ts) | 15 | 0 |
| [B24FormField](../src/runtime/components/FormField.vue) | [FormField](../test/components/FormField.spec.ts) | 11 | 0 |
| [B24Header](../src/runtime/components/Header.vue) | [Header](../test/components/Header.spec.ts) | 9 | 0 |
| [B24Icon](../src/runtime/components/Icon.vue) | [Icon](../test/components/Icon.spec.ts) | — | — |
| [B24Input](../src/runtime/components/Input.vue) | [Input](../test/components/Input.spec.ts) | 26 | 1 |
| [B24InputDate](../src/runtime/components/InputDate.vue) | [InputDate](../test/components/InputDate.spec.ts) | 20 | 0 |
| [B24InputMenu](../src/runtime/components/InputMenu.vue) | [InputMenu](../test/components/InputMenu.spec.ts) | 39 | 6 |
| [B24InputNumber](../src/runtime/components/InputNumber.vue) | [InputNumber](../test/components/InputNumber.spec.ts) | 24 | 0 |
| [B24InputRating](../src/runtime/components/InputRating.vue) | [InputRating](../test/components/InputRating.spec.ts) | 13 | 0 |
| [B24InputTags](../src/runtime/components/InputTags.vue) | [InputTags](../test/components/InputTags.spec.ts) | 18 | 0 |
| [B24InputTime](../src/runtime/components/InputTime.vue) | [InputTime](../test/components/InputTime.spec.ts) | 18 | 0 |
| [B24Kbd](../src/runtime/components/Kbd.vue) | [Kbd](../test/components/Kbd.spec.ts) | 6 | 0 |
| [B24Link](../src/runtime/components/Link.vue) | [Link](../test/components/Link.spec.ts) | 4 | 0 |
| [B24LinkBase](../src/runtime/components/LinkBase.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [B24Listbox](../src/runtime/components/Listbox.vue) | [Listbox](../test/components/Listbox.spec.ts) | 19 | 2 |
| [B24LocaleSelect](../src/runtime/components/locale/LocaleSelect.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 1 | 0 |
| [B24Main](../src/runtime/components/Main.vue) | [Main](../test/components/Main.spec.ts) | 0 | 0 |
| [B24Marquee](../src/runtime/components/Marquee.vue) | [Marquee](../test/components/Marquee.spec.ts) | 8 | 0 |
| [B24Modal](../src/runtime/components/Modal.vue) | [Modal](../test/components/Modal.spec.ts) | 18 | 2 |
| [B24ModalDialogClose](../src/runtime/components/ModalDialogClose.vue) | [ModalDialogClose](../test/components/ModalDialogClose.spec.ts) | — | — |
| [B24Navbar](../src/runtime/components/Navbar.vue) | [Navbar](../test/components/Navbar.spec.ts) | — | — |
| [B24NavbarDivider](../src/runtime/components/NavbarDivider.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [B24NavbarSection](../src/runtime/components/NavbarSection.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [B24NavbarSpacer](../src/runtime/components/NavbarSpacer.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [B24NavigationMenu](../src/runtime/components/NavigationMenu.vue) | [NavigationMenu](../test/components/NavigationMenu.spec.ts) | 16 | 0 |
| [B24OverlayProvider](../src/runtime/components/OverlayProvider.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [B24Page](../src/runtime/components/Page.vue) | [Page](../test/components/Page.spec.ts) | 0 | 0 |
| [B24PageAnchors](../src/runtime/components/PageAnchors.vue) | [PageAnchors](../test/components/PageAnchors.spec.ts) | 2 | 0 |
| [B24PageAside](../src/runtime/components/PageAside.vue) | [PageAside](../test/components/PageAside.spec.ts) | 0 | 0 |
| [B24PageBody](../src/runtime/components/PageBody.vue) | [PageBody](../test/components/PageBody.spec.ts) | 0 | 0 |
| [B24PageCTA](../src/runtime/components/PageCTA.vue) | [PageCTA](../test/components/PageCTA.spec.ts) | 7 | 0 |
| [B24PageCard](../src/runtime/components/PageCard.vue) | [PageCard](../test/components/PageCard.spec.ts) | 11 | 0 |
| [B24PageCardGroup](../src/runtime/components/PageCardGroup.vue) | [PageCardGroup](../test/components/PageCardGroup.spec.ts) | 2 | 0 |
| [B24PageColumns](../src/runtime/components/PageColumns.vue) | [PageColumns](../test/components/PageColumns.spec.ts) | 1 | 0 |
| [B24PageFeature](../src/runtime/components/PageFeature.vue) | [PageFeature](../test/components/PageFeature.spec.ts) | 5 | 0 |
| [B24PageGrid](../src/runtime/components/PageGrid.vue) | [PageGrid](../test/components/PageGrid.spec.ts) | 2 | 0 |
| [B24PageHeader](../src/runtime/components/PageHeader.vue) | [PageHeader](../test/components/PageHeader.spec.ts) | 4 | 0 |
| [B24PageHero](../src/runtime/components/PageHero.vue) | [PageHero](../test/components/PageHero.spec.ts) | 7 | 0 |
| [B24PageLinks](../src/runtime/components/PageLinks.vue) | [PageLinks](../test/components/PageLinks.spec.ts) | 2 | 0 |
| [B24PageList](../src/runtime/components/PageList.vue) | [PageList](../test/components/PageList.spec.ts) | 2 | 0 |
| [B24PageLogos](../src/runtime/components/PageLogos.vue) | [PageLogos](../test/components/PageLogos.spec.ts) | 5 | 0 |
| [B24PageSection](../src/runtime/components/PageSection.vue) | [PageSection](../test/components/PageSection.spec.ts) | 9 | 0 |
| [B24Pagination](../src/runtime/components/Pagination.vue) | [Pagination](../test/components/Pagination.spec.ts) | 11 | 0 |
| [B24PinInput](../src/runtime/components/PinInput.vue) | [PinInput](../test/components/PinInput.spec.ts) | 16 | 0 |
| [B24Popover](../src/runtime/components/Popover.vue) | [Popover](../test/components/Popover.spec.ts) | 14 | 0 |
| [B24PricingPlan](../src/runtime/components/PricingPlan.vue) | [PricingPlan](../test/components/PricingPlan.spec.ts) | 15 | 0 |
| [B24PricingPlans](../src/runtime/components/PricingPlans.vue) | [PricingPlans](../test/components/PricingPlans.spec.ts) | 4 | 0 |
| [B24PricingTable](../src/runtime/components/PricingTable.vue) | [PricingTable](../test/components/PricingTable.spec.ts) | 3 | 0 |
| [B24Progress](../src/runtime/components/Progress.vue) | [Progress](../test/components/Progress.spec.ts) | 10 | 0 |
| [B24ProgressGroup](../src/runtime/components/ProgressGroup.vue) | [ProgressGroup](../test/components/ProgressGroup.spec.ts) | 9 | 0 |
| [B24PromoModal](../src/runtime/components/PromoModal.vue) | [PromoModal](../test/components/PromoModal.spec.ts) | 9 | 0 |
| [B24RadioGroup](../src/runtime/components/RadioGroup.vue) | [RadioGroup](../test/components/RadioGroup.spec.ts) | 13 | 0 |
| [B24Range](../src/runtime/components/Range.vue) | [Range](../test/components/Range.spec.ts) | 12 | 0 |
| [B24ScrollArea](../src/runtime/components/ScrollArea.vue) | [ScrollArea](../test/components/ScrollArea.spec.ts) | 9 | 2 |
| [B24Select](../src/runtime/components/Select.vue) | [Select](../test/components/Select.spec.ts) | 31 | 3 |
| [B24SelectMenu](../src/runtime/components/SelectMenu.vue) | [SelectMenu](../test/components/SelectMenu.spec.ts) | 37 | 6 |
| [B24Separator](../src/runtime/components/Separator.vue) | [Separator](../test/components/Separator.spec.ts) | 9 | 0 |
| [B24Sidebar](../src/runtime/components/Sidebar.vue) | [Sidebar](../test/components/Sidebar.spec.ts) | 14 | 1 |
| [B24SidebarBody](../src/runtime/components/SidebarBody.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [B24SidebarFooter](../src/runtime/components/SidebarFooter.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [B24SidebarHeader](../src/runtime/components/SidebarHeader.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [B24SidebarHeading](../src/runtime/components/SidebarHeading.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [B24SidebarLayout](../src/runtime/components/SidebarLayout.vue) | [SidebarLayout](../test/components/SidebarLayout.spec.ts) | 0 | 0 |
| [B24SidebarSection](../src/runtime/components/SidebarSection.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [B24SidebarSpacer](../src/runtime/components/SidebarSpacer.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [B24Skeleton](../src/runtime/components/Skeleton.vue) | [Skeleton](../test/components/Skeleton.spec.ts) | 3 | 0 |
| [B24Slideover](../src/runtime/components/Slideover.vue) | [Slideover](../test/components/Slideover.spec.ts) | 17 | 1 |
| [B24Splitter](../src/runtime/components/Splitter.vue) | [Splitter](../test/components/Splitter.spec.ts) | 6 | 0 |
| [B24Stat](../src/runtime/components/Stat.vue) | [Stat](../test/components/Stat.spec.ts) | 4 | 0 |
| [B24Stepper](../src/runtime/components/Stepper.vue) | [Stepper](../test/components/Stepper.spec.ts) | 10 | 0 |
| [B24Switch](../src/runtime/components/Switch.vue) | [Switch](../test/components/Switch.spec.ts) | 10 | 0 |
| [B24Table](../src/runtime/components/Table.vue) | [Table](../test/components/Table.spec.ts) | 28 | 2 |
| [B24TableWrapper](../src/runtime/components/TableWrapper.vue) | [TableWrapper](../test/components/TableWrapper.spec.ts) | 8 | 0 |
| [B24Tabs](../src/runtime/components/Tabs.vue) | [Tabs](../test/components/Tabs.spec.ts) | 11 | 0 |
| [B24Textarea](../src/runtime/components/Textarea.vue) | [Textarea](../test/components/Textarea.spec.ts) | 18 | 0 |
| [B24Theme](../src/runtime/components/Theme.vue) | [Theme](../test/components/Theme.spec.ts) | 7 | 1 |
| [B24Timeline](../src/runtime/components/Timeline.vue) | [Timeline](../test/components/Timeline.spec.ts) | 11 | 0 |
| [B24Toast](../src/runtime/components/Toast.vue) | [Toast](../test/components/Toast.spec.ts) | 20 | 0 |
| [B24Toaster](../src/runtime/components/Toaster.vue) | [Toast](../test/components/Toast.spec.ts) | — | — |
| [B24Toggle](../src/runtime/components/Toggle.vue) | [Toggle](../test/components/Toggle.spec.ts) | 8 | 0 |
| [B24ToggleGroup](../src/runtime/components/ToggleGroup.vue) | [ToggleGroup](../test/components/ToggleGroup.spec.ts) | 11 | 0 |
| [B24Tooltip](../src/runtime/components/Tooltip.vue) | [Tooltip](../test/components/Tooltip.spec.ts) | 10 | 0 |
| [B24Tree](../src/runtime/components/Tree.vue) | [Tree](../test/components/Tree.spec.ts) | 17 | 0 |
| [B24User](../src/runtime/components/User.vue) | [User](../test/components/User.spec.ts) | 8 | 0 |
| [ProseA](../src/runtime/components/prose/A.vue) | [prose/UnsafeComponent](../test/components/prose/UnsafeComponent.spec.ts) | — | — |
| [ProseAccordion](../src/runtime/components/prose/Accordion.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseAccordionItem](../src/runtime/components/prose/AccordionItem.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseBadge](../src/runtime/components/prose/Badge.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseBlockquote](../src/runtime/components/prose/Blockquote.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseCallout](../src/runtime/components/prose/Callout.vue) | [prose/Callout](../test/components/prose/Callout.spec.ts) | — | — |
| [ProseCard](../src/runtime/components/prose/Card.vue) | [prose/Card](../test/components/prose/Card.spec.ts) | — | — |
| [ProseCardGroup](../src/runtime/components/prose/CardGroup.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseCaution](../src/runtime/components/prose/callout/Caution.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseCode](../src/runtime/components/prose/Code.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseCodeCollapse](../src/runtime/components/prose/CodeCollapse.vue) | [prose/CodeCollapse](../test/components/prose/CodeCollapse.spec.ts) | — | — |
| [ProseCodeGroup](../src/runtime/components/prose/CodeGroup.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseCodeIcon](../src/runtime/components/prose/CodeIcon.vue) | [ProsePre](../test/components/ProsePre.spec.ts) | — | — |
| [ProseCodePreview](../src/runtime/components/prose/CodePreview.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseCodeTree](../src/runtime/components/prose/CodeTree.vue) | [prose/CodeTree](../test/components/prose/CodeTree.spec.ts) | — | — |
| [ProseCollapsible](../src/runtime/components/prose/Collapsible.vue) | [prose/Collapsible](../test/components/prose/Collapsible.spec.ts) | — | — |
| [ProseEm](../src/runtime/components/prose/Em.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseField](../src/runtime/components/prose/Field.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseFieldGroup](../src/runtime/components/prose/FieldGroup.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseH1](../src/runtime/components/prose/H1.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseH2](../src/runtime/components/prose/H2.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseH3](../src/runtime/components/prose/H3.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseH4](../src/runtime/components/prose/H4.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseH5](../src/runtime/components/prose/H5.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseH6](../src/runtime/components/prose/H6.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseHr](../src/runtime/components/prose/Hr.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseIcon](../src/runtime/components/prose/Icon.vue) | [prose/Icon](../test/components/prose/Icon.spec.ts) | — | — |
| [ProseImg](../src/runtime/components/prose/Img.vue) | [prose/Img](../test/components/prose/Img.spec.ts) | — | — |
| [ProseKbd](../src/runtime/components/prose/Kbd.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseLi](../src/runtime/components/prose/Li.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseNote](../src/runtime/components/prose/callout/Note.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseOl](../src/runtime/components/prose/Ol.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseP](../src/runtime/components/prose/P.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProsePre](../src/runtime/components/prose/Pre.vue) | [ProsePre](../test/components/ProsePre.spec.ts) | — | — |
| [ProsePrompt](../src/runtime/components/prose/Prompt.vue) | [ProsePrompt](../test/components/ProsePrompt.spec.ts) | — | — |
| [ProseScript](../src/runtime/components/prose/Script.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseSteps](../src/runtime/components/prose/Steps.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseStrong](../src/runtime/components/prose/Strong.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseTable](../src/runtime/components/prose/Table.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseTabs](../src/runtime/components/prose/Tabs.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseTabsItem](../src/runtime/components/prose/TabsItem.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseTbody](../src/runtime/components/prose/Tbody.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseTd](../src/runtime/components/prose/Td.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseTh](../src/runtime/components/prose/Th.vue) | [prose/Th](../test/components/prose/Th.spec.ts) | — | — |
| [ProseThead](../src/runtime/components/prose/Thead.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseTip](../src/runtime/components/prose/callout/Tip.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseTr](../src/runtime/components/prose/Tr.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseUl](../src/runtime/components/prose/Ul.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
| [ProseWarning](../src/runtime/components/prose/callout/Warning.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | — | — |
