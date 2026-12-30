# Quality Matrix

[Карта](project-map.md) · [API](component-registry.md) · [Сценарии](ux-patterns.md) · [Проектирование](agent-design.md)

## Изменения после среза

Агентский цикл перенесён во внешние Skills. [План и результаты](agent-design.md). Таблица ниже сохраняет исторический срез библиотеки.

## Как читать результаты

Срез #562, 21 декабря 2026. Стенд https://b24-ui.bx-shef.by/ до выкладки PR, сборка `aea8ea0c-5dd2-46a3-8211-7fb25711d3f3`. Локальная база исходников `795fe4c`. Идентификатор сборки проверен повторно. Ссылки на страницы всегда ведут в каноническую документацию, независимо от стенда прогона. У каждой из 209 строк есть ссылка на исходник и на тест. Прямой файл относится к самому компоненту, общий файл проверяет его в составе сценария. Например, ContextMenuContent и DropdownMenuContent проверяются через родительские меню, Toaster через Toast, OverlayProvider через App. LibraryComposition проверяет, среди прочего, семантику Prose, регистрацию и снятие плагинов редактора, локаль и слоты старой раскладки.

- **В Play** — число ссылок на странице, включая повторные. Всего 144 страницы с учётом обзора Chat без отдельного компонента. Из 1 303 блоков 1 262 содержат ссылку. Уникальных ссылок 1 231, повторных 31.
- **Вне Play** — блоки с отметкой недоступности однофайлового примера. Всего 41. [Список с причинами](../test/smoke/play-exceptions.json) сверяется с исходниками при запуске тестов. Прочерк означает отсутствие собственной страницы в каталоге components, включая типографику с отдельным разделом. Ноль означает, что страница проверена и таких блоков нет.
- **Проверки Vue и Nuxt** — исходные 158 файлов дали 8 708 успешных проверок. Позднее в [задаче по состояниям Form](https://github.com/bx-shef/b24-ui/issues/568) возвращены проверки touchedFields, dirtyFields, blurredFields. Строка Form обновлена после трёх запусков в двух окружениях. Для дополнений LibraryComposition — 56 тестов на окружение. Состав проверок различается от семантики и снимков DOM до событий, клавиатуры и смены состояния.

- **Успех / пропуск в файле** — итог всего связанного spec-файла по отчёту Vitest. Файлы повторяются, строки нельзя складывать. Знак «Vue + Nuxt» означает два прогона. Исключения Vue определены в [списке окружений](../test/vitest-include.ts).
- **Действие** — дополнительный сценарий первого доступного блока по [браузерному тесту](../test/smoke/playground-interactions.mjs). 26 из 26 сценариев прошли. Прочерк не означает отказ. Проверка Form охватывает все примеры и вынесена отдельно. У Prose проверены семантика и композиция по spec-файлам. Раздел typography в проход ссылок components не входит.

## Браузер и исходники

Каждая из 1 231 уникальной ссылки прошла проверку загрузки кода в редактор и монтирования в Chromium без сообщений об ошибке в Play. Для 41 блока без ссылки этот результат неприменим.

- На сайте проверены все 15 примеров Form с действиями. Среди проверок — ошибочная и повторная отправка, переход фокуса, очистка, добавление и удаление вложенной записи, отмена и открытие календаря.
- Для 41 блока без ссылки Play проверка выполнена на странице документации. У 40 обнаружено содержимое в контейнере примера, у ContentSearch — встроенный iframe. Это подтверждает размещение примера, без проверки работы приложения внутри iframe.
- При разборе 1 231 разных App.vue через describeExample все дали описание, неизвестных тегов B24 и Prose не найдено. Для Toast изучены все 20 исходных блоков. Обращение через useToast объясняет, почему выбор справки только по тегам терял уведомление.

## Контраст Play

По решению владельца в #304 у залитых кнопок success и alert сохраняется белый текст Air (#647). Проверка сравнивает исходные значения без округления. В светлой теме минимумы составляют около 2,07 и 3,12, в тёмной — 2,87 и 3,66 соответственно. Снижение контраста, отсутствие заливки или замена белого текста приводят к ошибке. Результат ниже 4,5:1 отмечается отдельным предупреждением с величиной отклонения. Для вторичного текста порог 4,5:1 остаётся обязательным.

## Воспроизведение

Проверка каталога открывает встроенные примеры сразу в редакторе и проверяет изоляцию iframe. Запуск разрешён только в локальном образе документации на `http://127.0.0.1:3000`. Перед ручным запуском проверьте содержимое и происхождение образа. Указывайте `PLAYGROUND_REVIEWED_IMAGE=yes` только для собственной проверенной сборки. В GitHub Actions используется локальный сервис из опубликованного командой образа и запуск по расписанию или вручную из main. Проверка не даёт согласия на исполнение проектов с публичных адресов.

Для этой проверки нужен отдельный playwright-core 1.66.1. Он блокирует регистрацию Service Worker без чтения недоступного свойства в изолированном iframe. Браузер получает HTML Play из того же локального образа через временный сервер на 127.0.0.1. Он отдаёт только предварительно проверенную страницу без перенаправлений. Так Chromium видит локальный адрес и разрешает загрузку CSS.

Из корня после подготовки проекта. Нужны браузер Playwright и собранные метаданные. Проверяй сборку из того же коммита. Для локального стенда задай PLAYGROUND_SITE, для выгрузки с сервера укажи DOCS_PUBLIC с каталогом public той же сборки. Генератор сверяет origin и id сборки с отчётом, наличие метаданных с предыдущим реестром. Привязку сборки к коммиту проверяй по CI. Запускай полный каталог без шардов с новым путём отчёта. Запускай генератор только после успешного завершения проверок.

```sh
pnpm exec vitest run test/components --reporter=json --outputFile=/tmp/component-tests.json
pnpm exec vitest run test/utils/play-project.spec.ts test/utils/docs-chat-route.spec.ts test/utils/play-air.spec.ts
export PLAYGROUND_SITE=http://127.0.0.1:3000
PW_DIR=$(mktemp -d)
npm install --prefix "$PW_DIR" --ignore-scripts --no-save playwright-core@1.66.1
export PLAYWRIGHT_CORE="$PW_DIR/node_modules/playwright-core"
export CHROME_PATH=$(command -v google-chrome)
PLAYGROUND_REVIEWED_IMAGE=yes PLAYGROUND_INTERACTIONS=1 PLAYGROUND_REPORT=/tmp/play-coverage.json node test/smoke/playground-catalog.mjs
node scripts/library-quality.mjs /tmp/play-coverage.json /tmp/component-tests.json
```

Команды воспроизводят групповые тесты и проход с 26 действиями. В срезе #562 для экономии времени использовались параллельный обход, повторное использование сетевых ответов и отдельный прогон действий. Дополнительные проверки этого среза выполняются отдельно.

1. Для блоков без ссылки открой вкладку страницы, найди `data-playground-unavailable` и проверь наличие дочернего элемента в видимом контейнере `.vsk-preview` либо встроенного фрейма.
2. Для анализа кода возьми App.vue из уникальной ссылки Play, передай результат `parse` из vue/compiler-sfc в [describeExample](../playgrounds/repl/src/playExample.ts) и сравни имена тегов с реестром без учёта регистра и дефисов.
3. Для Form пройди примеры по порядку. В 1–7 вызови ошибку, введи валидную почту и пароль, проверь результат отправки, в шестом примере через консоль. В 8–10 проверь неверный тег, очистку сообщения и фокус по очереди на двух полях. В 11–15 проверь нативную валидацию, подписку с почтой, добавление и удаление, отмену изменения фамилии и открытие календаря из задачи.

Отчёт содержит счётчики страниц. Тест проходит ленивые вкладки, проверяет уникальные ссылки, загрузку App.vue в редактор, монтирование и отсутствие сообщения об ошибке. Сценарии [UX Patterns](ux-patterns.md) проверяются отдельно. При изменении каталога пересчитай сводку над таблицей и сохрани оставшиеся ограничения.

<!-- generated -->

| Компонент | Тест | Успех / пропуск в файле | Страница | В Play | Вне Play | Действие |
|---|---|---:|---|---:|---:|---|
| [B24Accordion](../src/runtime/components/Accordion.vue) | [Accordion](../test/components/Accordion.spec.ts) | 44 / 0 · Vue + Nuxt | [accordion](https://b24-ui.bx-shef.by/docs/components/accordion/) | 13 | 0 | да |
| [B24Advice](../src/runtime/components/Advice.vue) | [Advice](../test/components/Advice.spec.ts) | 20 / 0 · Vue + Nuxt | [advice](https://b24-ui.bx-shef.by/docs/components/advice/) | 5 | 0 | — |
| [B24Alert](../src/runtime/components/Alert.vue) | [Alert](../test/components/Alert.spec.ts) | 36 / 0 · Vue + Nuxt | [alert](https://b24-ui.bx-shef.by/docs/components/alert/) | 11 | 0 | — |
| [B24App](../src/runtime/components/App.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [app](https://b24-ui.bx-shef.by/docs/components/app/) | 0 | 0 | — |
| [B24AuthForm](../src/runtime/components/AuthForm.vue) | [AuthForm](../test/components/AuthForm.spec.ts) | 54 / 0 · Vue + Nuxt | [auth-form](https://b24-ui.bx-shef.by/docs/components/auth-form/) | 10 | 0 | — |
| [B24Avatar](../src/runtime/components/Avatar.vue) | [Avatar](../test/components/Avatar.spec.ts) | 80 / 0 · Vue + Nuxt | [avatar](https://b24-ui.bx-shef.by/docs/components/avatar/) | 10 | 0 | — |
| [B24AvatarGroup](../src/runtime/components/AvatarGroup.vue) | [AvatarGroup](../test/components/AvatarGroup.spec.ts) | 64 / 0 · Vue + Nuxt | [avatar-group](https://b24-ui.bx-shef.by/docs/components/avatar-group/) | 8 | 0 | — |
| [B24Badge](../src/runtime/components/Badge.vue) | [Badge](../test/components/Badge.spec.ts) | 46 / 0 · Vue + Nuxt | [badge](https://b24-ui.bx-shef.by/docs/components/badge/) | 9 | 0 | — |
| [B24Banner](../src/runtime/components/Banner.vue) | [Banner](../test/components/Banner.spec.ts) | 38 / 0 · Vue + Nuxt | [banner](https://b24-ui.bx-shef.by/docs/components/banner/) | 7 | 0 | — |
| [B24BarList](../src/runtime/components/BarList.vue) | [BarList](../test/components/BarList.spec.ts) | 42 / 0 · Vue + Nuxt | [bar-list](https://b24-ui.bx-shef.by/docs/components/bar-list/) | 1 | 0 | — |
| [B24BlogPost](../src/runtime/components/BlogPost.vue) | [BlogPost](../test/components/BlogPost.spec.ts) | 64 / 0 · Vue + Nuxt | [blog-post](https://b24-ui.bx-shef.by/docs/components/blog-post/) | 11 | 0 | — |
| [B24BlogPosts](../src/runtime/components/BlogPosts.vue) | [BlogPosts](../test/components/BlogPosts.spec.ts) | 12 / 0 · Vue + Nuxt | [blog-posts](https://b24-ui.bx-shef.by/docs/components/blog-posts/) | 2 | 0 | — |
| [B24Breadcrumb](../src/runtime/components/Breadcrumb.vue) | [Breadcrumb](../test/components/Breadcrumb.spec.ts) | 28 / 0 · Vue + Nuxt | [breadcrumb](https://b24-ui.bx-shef.by/docs/components/breadcrumb/) | 6 | 0 | — |
| [B24Button](../src/runtime/components/Button.vue) | [Button](../test/components/Button.spec.ts) | 234 / 0 · Vue + Nuxt | [button](https://b24-ui.bx-shef.by/docs/components/button/) | 20 | 0 | — |
| [B24Calendar](../src/runtime/components/Calendar.vue) | [Calendar](../test/components/Calendar.spec.ts) | 128 / 0 · Vue + Nuxt | [calendar](https://b24-ui.bx-shef.by/docs/components/calendar/) | 30 | 0 | — |
| [B24Card](../src/runtime/components/Card.vue) | [Card](../test/components/Card.spec.ts) | 88 / 0 · Vue + Nuxt | [card](https://b24-ui.bx-shef.by/docs/components/card/) | 7 | 0 | — |
| [B24Carousel](../src/runtime/components/Carousel.vue) | [Carousel](../test/components/Carousel.spec.ts) | 46 / 0 · Vue + Nuxt | [carousel](https://b24-ui.bx-shef.by/docs/components/carousel/) | 16 | 0 | — |
| [B24ChangelogVersion](../src/runtime/components/ChangelogVersion.vue) | [ChangelogVersion](../test/components/ChangelogVersion.spec.ts) | 56 / 0 · Vue + Nuxt | [changelog-version](https://b24-ui.bx-shef.by/docs/components/changelog-version/) | 9 | 0 | — |
| [B24ChangelogVersions](../src/runtime/components/ChangelogVersions.vue) | [ChangelogVersions](../test/components/ChangelogVersions.spec.ts) | 16 / 0 · Vue + Nuxt | [changelog-versions](https://b24-ui.bx-shef.by/docs/components/changelog-versions/) | 4 | 0 | — |
| [B24Chart](../src/runtime/components/Chart.vue) | [Chart](../test/components/Chart.spec.ts) | 76 / 0 · Vue + Nuxt | [chart](https://b24-ui.bx-shef.by/docs/components/chart/) | 17 | 0 | — |
| [B24ChatAttachment](../src/runtime/components/ChatAttachment.vue) | [ChatAttachment](../test/components/ChatAttachment.spec.ts) | 52 / 0 · Vue + Nuxt | [chat-attachment](https://b24-ui.bx-shef.by/docs/components/chat-attachment/) | 9 | 0 | — |
| [B24ChatMessage](../src/runtime/components/ChatMessage.vue) | [ChatMessage](../test/components/ChatMessage.spec.ts) | 60 / 0 · Vue + Nuxt | [chat-message](https://b24-ui.bx-shef.by/docs/components/chat-message/) | 8 | 0 | — |
| [B24ChatMessages](../src/runtime/components/ChatMessages.vue) | [ChatMessages](../test/components/ChatMessages.spec.ts) | 60 / 0 · Vue + Nuxt | [chat-messages](https://b24-ui.bx-shef.by/docs/components/chat-messages/) | 8 | 0 | — |
| [B24ChatPalette](../src/runtime/components/ChatPalette.vue) | [ChatPalette](../test/components/ChatPalette.spec.ts) | 12 / 0 · Vue + Nuxt | [chat-palette](https://b24-ui.bx-shef.by/docs/components/chat-palette/) | 2 | 0 | — |
| [B24ChatPrompt](../src/runtime/components/ChatPrompt.vue) | [ChatPrompt](../test/components/ChatPrompt.spec.ts) | 122 / 0 · Vue + Nuxt | [chat-prompt](https://b24-ui.bx-shef.by/docs/components/chat-prompt/) | 4 | 0 | да |
| [B24ChatPromptSubmit](../src/runtime/components/ChatPromptSubmit.vue) | [ChatPromptSubmit](../test/components/ChatPromptSubmit.spec.ts) | 34 / 0 · Vue + Nuxt | [chat-prompt-submit](https://b24-ui.bx-shef.by/docs/components/chat-prompt-submit/) | 4 | 0 | — |
| [B24ChatReasoning](../src/runtime/components/ChatReasoning.vue) | [ChatReasoning](../test/components/ChatReasoning.spec.ts) | 32 / 0 · Vue + Nuxt | [chat-reasoning](https://b24-ui.bx-shef.by/docs/components/chat-reasoning/) | 7 | 0 | — |
| [B24ChatShimmer](../src/runtime/components/ChatShimmer.vue) | [ChatShimmer](../test/components/ChatShimmer.spec.ts) | 12 / 0 · Vue + Nuxt | [chat-shimmer](https://b24-ui.bx-shef.by/docs/components/chat-shimmer/) | 3 | 0 | — |
| [B24ChatTool](../src/runtime/components/ChatTool.vue) | [ChatTool](../test/components/ChatTool.spec.ts) | 58 / 0 · Vue + Nuxt | [chat-tool](https://b24-ui.bx-shef.by/docs/components/chat-tool/) | 15 | 0 | — |
| [B24Checkbox](../src/runtime/components/Checkbox.vue) | [Checkbox](../test/components/Checkbox.spec.ts) | 64 / 0 · Vue + Nuxt | [checkbox](https://b24-ui.bx-shef.by/docs/components/checkbox/) | 11 | 0 | да |
| [B24CheckboxGroup](../src/runtime/components/CheckboxGroup.vue) | [CheckboxGroup](../test/components/CheckboxGroup.spec.ts) | 100 / 0 · Vue + Nuxt | [checkbox-group](https://b24-ui.bx-shef.by/docs/components/checkbox-group/) | 14 | 0 | да |
| [B24Chip](../src/runtime/components/Chip.vue) | [Chip](../test/components/Chip.spec.ts) | 34 / 0 · Vue + Nuxt | [chip](https://b24-ui.bx-shef.by/docs/components/chip/) | 11 | 0 | — |
| [B24Collapsible](../src/runtime/components/Collapsible.vue) | [Collapsible](../test/components/Collapsible.spec.ts) | 18 / 0 · Vue + Nuxt | [collapsible](https://b24-ui.bx-shef.by/docs/components/collapsible/) | 5 | 0 | да |
| [B24ColorModeAvatar](../src/runtime/components/color-mode/ColorModeAvatar.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [color-mode-avatar](https://b24-ui.bx-shef.by/docs/components/color-mode-avatar/) | 1 | 0 | — |
| [B24ColorModeButton](../src/runtime/components/color-mode/ColorModeButton.vue) | [color-mode/ColorModeButton](../test/components/color-mode/ColorModeButton.spec.ts) | 2 / 0 · Vue + Nuxt | [color-mode-button](https://b24-ui.bx-shef.by/docs/components/color-mode-button/) | 1 | 0 | — |
| [B24ColorModeImage](../src/runtime/components/color-mode/ColorModeImage.vue) | [color-mode/ColorModeImage](../test/components/color-mode/ColorModeImage.spec.ts) | 6 / 0 · Nuxt | [color-mode-image](https://b24-ui.bx-shef.by/docs/components/color-mode-image/) | 1 | 0 | — |
| [B24ColorModeSelect](../src/runtime/components/color-mode/ColorModeSelect.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [color-mode-select](https://b24-ui.bx-shef.by/docs/components/color-mode-select/) | 1 | 0 | — |
| [B24ColorModeSwitch](../src/runtime/components/color-mode/ColorModeSwitch.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [color-mode-switch](https://b24-ui.bx-shef.by/docs/components/color-mode-switch/) | 1 | 0 | — |
| [B24ColorPicker](../src/runtime/components/ColorPicker.vue) | [ColorPicker](../test/components/ColorPicker.spec.ts) | 30 / 0 · Vue + Nuxt | [color-picker](https://b24-ui.bx-shef.by/docs/components/color-picker/) | 10 | 0 | — |
| [B24CommandPalette](../src/runtime/components/CommandPalette.vue) | [CommandPalette](../test/components/CommandPalette.spec.ts) | 122 / 0 · Vue + Nuxt | [command-palette](https://b24-ui.bx-shef.by/docs/components/command-palette/) | 24 | 5 | да |
| [B24Container](../src/runtime/components/Container.vue) | [Container](../test/components/Container.spec.ts) | 8 / 0 · Vue + Nuxt | [container](https://b24-ui.bx-shef.by/docs/components/container/) | 1 | 0 | — |
| [B24ContentNavigation](../src/runtime/components/content/ContentNavigation.vue) | [content/ContentNavigation](../test/components/content/ContentNavigation.spec.ts) | 26 / 0 · Nuxt | [content-navigation](https://b24-ui.bx-shef.by/docs/components/content-navigation/) | 6 | 0 | — |
| [B24ContentSearch](../src/runtime/components/content/ContentSearch.vue) | [content/ContentSearch](../test/components/content/ContentSearch.spec.ts) | 23 / 0 · Nuxt | [content-search](https://b24-ui.bx-shef.by/docs/components/content-search/) | 0 | 1 | — |
| [B24ContentSearchButton](../src/runtime/components/content/ContentSearchButton.vue) | [content/ContentSearchButton](../test/components/content/ContentSearchButton.spec.ts) | 6 / 0 · Nuxt | [content-search-button](https://b24-ui.bx-shef.by/docs/components/content-search-button/) | 4 | 0 | — |
| [B24ContentSurround](../src/runtime/components/content/ContentSurround.vue) | [content/ContentSurround](../test/components/content/ContentSurround.spec.ts) | 9 / 0 · Nuxt | [content-surround](https://b24-ui.bx-shef.by/docs/components/content-surround/) | 1 | 1 | — |
| [B24ContentToc](../src/runtime/components/content/ContentToc.vue) | [content/ContentToc](../test/components/content/ContentToc.spec.ts) | 16 / 0 · Nuxt | [content-toc](https://b24-ui.bx-shef.by/docs/components/content-toc/) | 1 | 1 | — |
| [B24ContextMenu](../src/runtime/components/ContextMenu.vue) | [ContextMenu](../test/components/ContextMenu.spec.ts) | 52 / 0 · Vue + Nuxt | [context-menu](https://b24-ui.bx-shef.by/docs/components/context-menu/) | 9 | 0 | — |
| [B24ContextMenuContent](../src/runtime/components/ContextMenuContent.vue) | [ContextMenu](../test/components/ContextMenu.spec.ts) | 52 / 0 · Vue + Nuxt | исходник | — | — | — |
| [B24Countdown](../src/runtime/components/Countdown.vue) | [Countdown](../test/components/Countdown.spec.ts) | 92 / 0 · Vue + Nuxt | [countdown](https://b24-ui.bx-shef.by/docs/components/countdown/) | 9 | 0 | — |
| [B24DashboardGroup](../src/runtime/components/DashboardGroup.vue) | [DashboardGroup](../test/components/DashboardGroup.spec.ts) | 8 / 0 · Vue + Nuxt | [dashboard-group](https://b24-ui.bx-shef.by/docs/components/dashboard-group/) | 0 | 0 | — |
| [B24DashboardNavbar](../src/runtime/components/DashboardNavbar.vue) | [DashboardNavbar](../test/components/DashboardNavbar.spec.ts) | 36 / 0 · Vue + Nuxt | [dashboard-navbar](https://b24-ui.bx-shef.by/docs/components/dashboard-navbar/) | 5 | 0 | — |
| [B24DashboardPanel](../src/runtime/components/DashboardPanel.vue) | [DashboardPanel](../test/components/DashboardPanel.spec.ts) | 26 / 0 · Vue + Nuxt | [dashboard-panel](https://b24-ui.bx-shef.by/docs/components/dashboard-panel/) | 3 | 0 | — |
| [B24DashboardResizeHandle](../src/runtime/components/DashboardResizeHandle.vue) | [DashboardResizeHandle](../test/components/DashboardResizeHandle.spec.ts) | 8 / 0 · Vue + Nuxt | [dashboard-resize-handle](https://b24-ui.bx-shef.by/docs/components/dashboard-resize-handle/) | 0 | 0 | — |
| [B24DashboardSearch](../src/runtime/components/DashboardSearch.vue) | [DashboardSearch](../test/components/DashboardSearch.spec.ts) | 38 / 0 · Vue + Nuxt | [dashboard-search](https://b24-ui.bx-shef.by/docs/components/dashboard-search/) | 0 | 0 | — |
| [B24DashboardSearchButton](../src/runtime/components/DashboardSearchButton.vue) | [DashboardSearchButton](../test/components/DashboardSearchButton.spec.ts) | 14 / 0 · Vue + Nuxt | [dashboard-search-button](https://b24-ui.bx-shef.by/docs/components/dashboard-search-button/) | 4 | 0 | — |
| [B24DashboardSidebar](../src/runtime/components/DashboardSidebar.vue) | [DashboardSidebar](../test/components/DashboardSidebar.spec.ts) | 66 / 0 · Vue + Nuxt | [dashboard-sidebar](https://b24-ui.bx-shef.by/docs/components/dashboard-sidebar/) | 12 | 0 | — |
| [B24DashboardSidebarCollapse](../src/runtime/components/DashboardSidebarCollapse.vue) | [DashboardSidebarCollapse](../test/components/DashboardSidebarCollapse.spec.ts) | 10 / 0 · Vue + Nuxt | [dashboard-sidebar-collapse](https://b24-ui.bx-shef.by/docs/components/dashboard-sidebar-collapse/) | 2 | 0 | — |
| [B24DashboardSidebarToggle](../src/runtime/components/DashboardSidebarToggle.vue) | [DashboardSidebarToggle](../test/components/DashboardSidebarToggle.spec.ts) | 10 / 0 · Vue + Nuxt | [dashboard-sidebar-toggle](https://b24-ui.bx-shef.by/docs/components/dashboard-sidebar-toggle/) | 2 | 0 | — |
| [B24DashboardToolbar](../src/runtime/components/DashboardToolbar.vue) | [DashboardToolbar](../test/components/DashboardToolbar.spec.ts) | 14 / 0 · Vue + Nuxt | [dashboard-toolbar](https://b24-ui.bx-shef.by/docs/components/dashboard-toolbar/) | 1 | 0 | — |
| [B24DateTimePicker](../src/runtime/components/DateTimePicker.vue) | [DateTimePicker](../test/components/DateTimePicker.spec.ts) | 70 / 0 · Vue + Nuxt | [date-time-picker](https://b24-ui.bx-shef.by/docs/components/date-time-picker/) | 7 | 0 | — |
| [B24DescriptionList](../src/runtime/components/DescriptionList.vue) | [DescriptionList](../test/components/DescriptionList.spec.ts) | 50 / 0 · Vue + Nuxt | [description-list](https://b24-ui.bx-shef.by/docs/components/description-list/) | 11 | 0 | — |
| [B24Drawer](../src/runtime/components/Drawer.vue) | [Drawer](../test/components/Drawer.spec.ts) | 76 / 0 · Vue + Nuxt | [drawer](https://b24-ui.bx-shef.by/docs/components/drawer/) | 16 | 1 | да |
| [B24DropdownMenu](../src/runtime/components/DropdownMenu.vue) | [DropdownMenu](../test/components/DropdownMenu.spec.ts) | 88 / 0 · Vue + Nuxt | [dropdown-menu](https://b24-ui.bx-shef.by/docs/components/dropdown-menu/) | 16 | 1 | да |
| [B24DropdownMenuContent](../src/runtime/components/DropdownMenuContent.vue) | [DropdownMenu](../test/components/DropdownMenu.spec.ts) | 88 / 0 · Vue + Nuxt | исходник | — | — | — |
| [B24Editor](../src/runtime/components/Editor.vue) | [Editor](../test/components/Editor.spec.ts) | 18 / 0 · Vue + Nuxt | [editor](https://b24-ui.bx-shef.by/docs/components/editor/) | 8 | 2 | — |
| [B24EditorDragHandle](../src/runtime/components/EditorDragHandle.vue) | [EditorDragHandle](../test/components/EditorDragHandle.spec.ts) | 10 / 0 · Vue + Nuxt | [editor-drag-handle](https://b24-ui.bx-shef.by/docs/components/editor-drag-handle/) | 3 | 0 | — |
| [B24EditorEmojiMenu](../src/runtime/components/EditorEmojiMenu.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [editor-emoji-menu](https://b24-ui.bx-shef.by/docs/components/editor-emoji-menu/) | 2 | 0 | — |
| [B24EditorMentionMenu](../src/runtime/components/EditorMentionMenu.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [editor-mention-menu](https://b24-ui.bx-shef.by/docs/components/editor-mention-menu/) | 2 | 1 | — |
| [B24EditorSuggestionMenu](../src/runtime/components/EditorSuggestionMenu.vue) | [EditorSuggestionMenu](../test/components/EditorSuggestionMenu.spec.ts) | 2 / 0 · Vue + Nuxt | [editor-suggestion-menu](https://b24-ui.bx-shef.by/docs/components/editor-suggestion-menu/) | 2 | 0 | — |
| [B24EditorToolbar](../src/runtime/components/EditorToolbar.vue) | [EditorToolbar](../test/components/EditorToolbar.spec.ts) | 20 / 0 · Vue + Nuxt | [editor-toolbar](https://b24-ui.bx-shef.by/docs/components/editor-toolbar/) | 4 | 1 | — |
| [B24Empty](../src/runtime/components/Empty.vue) | [Empty](../test/components/Empty.spec.ts) | 90 / 0 · Vue + Nuxt | [empty](https://b24-ui.bx-shef.by/docs/components/empty/) | 11 | 0 | — |
| [B24Error](../src/runtime/components/Error.vue) | [Error](../test/components/Error.spec.ts) | 36 / 0 · Vue + Nuxt | [error](https://b24-ui.bx-shef.by/docs/components/error/) | 7 | 0 | — |
| [B24FieldGroup](../src/runtime/components/FieldGroup.vue) | [FieldGroup](../test/components/FieldGroup.spec.ts) | 22 / 0 · Vue + Nuxt | [field-group](https://b24-ui.bx-shef.by/docs/components/field-group/) | 8 | 0 | — |
| [B24FileUpload](../src/runtime/components/FileUpload.vue) | [FileUpload](../test/components/FileUpload.spec.ts) | 156 / 0 · Vue + Nuxt | [file-upload](https://b24-ui.bx-shef.by/docs/components/file-upload/) | 20 | 0 | — |
| [B24Footer](../src/runtime/components/Footer.vue) | [Footer](../test/components/Footer.spec.ts) | 18 / 0 · Vue + Nuxt | [footer](https://b24-ui.bx-shef.by/docs/components/footer/) | 1 | 0 | — |
| [B24FooterColumns](../src/runtime/components/FooterColumns.vue) | [FooterColumns](../test/components/FooterColumns.spec.ts) | 28 / 0 · Vue + Nuxt | [footer-columns](https://b24-ui.bx-shef.by/docs/components/footer-columns/) | 1 | 0 | — |
| [B24Form](../src/runtime/components/Form.vue) | [Form](../test/components/Form.spec.ts) | 150 / 0 · Vue + Nuxt | [form](https://b24-ui.bx-shef.by/docs/components/form/) | 15 | 0 | — |
| [B24FormField](../src/runtime/components/FormField.vue) | [FormField](../test/components/FormField.spec.ts) | 542 / 0 · Vue + Nuxt | [form-field](https://b24-ui.bx-shef.by/docs/components/form-field/) | 11 | 0 | — |
| [B24Header](../src/runtime/components/Header.vue) | [Header](../test/components/Header.spec.ts) | 50 / 0 · Vue + Nuxt | [header](https://b24-ui.bx-shef.by/docs/components/header/) | 9 | 0 | — |
| [B24Icon](../src/runtime/components/Icon.vue) | [Icon](../test/components/Icon.spec.ts) | 34 / 0 · Vue + Nuxt | исходник | — | — | — |
| [B24Input](../src/runtime/components/Input.vue) | [Input](../test/components/Input.spec.ts) | 122 / 0 · Vue + Nuxt | [input](https://b24-ui.bx-shef.by/docs/components/input/) | 26 | 1 | да |
| [B24InputDate](../src/runtime/components/InputDate.vue) | [InputDate](../test/components/InputDate.spec.ts) | 72 / 0 · Vue + Nuxt | [input-date](https://b24-ui.bx-shef.by/docs/components/input-date/) | 20 | 0 | — |
| [B24InputMenu](../src/runtime/components/InputMenu.vue) | [InputMenu](../test/components/InputMenu.spec.ts) | 214 / 0 · Vue + Nuxt | [input-menu](https://b24-ui.bx-shef.by/docs/components/input-menu/) | 39 | 6 | да |
| [B24InputNumber](../src/runtime/components/InputNumber.vue) | [InputNumber](../test/components/InputNumber.spec.ts) | 102 / 0 · Vue + Nuxt | [input-number](https://b24-ui.bx-shef.by/docs/components/input-number/) | 24 | 0 | — |
| [B24InputRating](../src/runtime/components/InputRating.vue) | [InputRating](../test/components/InputRating.spec.ts) | 74 / 0 · Vue + Nuxt | [input-rating](https://b24-ui.bx-shef.by/docs/components/input-rating/) | 13 | 0 | — |
| [B24InputTags](../src/runtime/components/InputTags.vue) | [InputTags](../test/components/InputTags.spec.ts) | 56 / 0 · Vue + Nuxt | [input-tags](https://b24-ui.bx-shef.by/docs/components/input-tags/) | 18 | 0 | — |
| [B24InputTime](../src/runtime/components/InputTime.vue) | [InputTime](../test/components/InputTime.spec.ts) | 82 / 0 · Vue + Nuxt | [input-time](https://b24-ui.bx-shef.by/docs/components/input-time/) | 18 | 0 | — |
| [B24Kbd](../src/runtime/components/Kbd.vue) | [Kbd](../test/components/Kbd.spec.ts) | 26 / 0 · Vue + Nuxt | [kbd](https://b24-ui.bx-shef.by/docs/components/kbd/) | 6 | 0 | — |
| [B24Link](../src/runtime/components/Link.vue) | [Link](../test/components/Link.spec.ts) | 50 / 0 · Vue + Nuxt | [link](https://b24-ui.bx-shef.by/docs/components/link/) | 4 | 0 | — |
| [B24LinkBase](../src/runtime/components/LinkBase.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | исходник | — | — | — |
| [B24Listbox](../src/runtime/components/Listbox.vue) | [Listbox](../test/components/Listbox.spec.ts) | 98 / 0 · Vue + Nuxt | [listbox](https://b24-ui.bx-shef.by/docs/components/listbox/) | 19 | 2 | да |
| [B24LocaleSelect](../src/runtime/components/locale/LocaleSelect.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [locale-select](https://b24-ui.bx-shef.by/docs/components/locale-select/) | 1 | 0 | — |
| [B24Main](../src/runtime/components/Main.vue) | [Main](../test/components/Main.spec.ts) | 8 / 0 · Vue + Nuxt | [main](https://b24-ui.bx-shef.by/docs/components/main/) | 0 | 0 | — |
| [B24Marquee](../src/runtime/components/Marquee.vue) | [Marquee](../test/components/Marquee.spec.ts) | 20 / 0 · Vue + Nuxt | [marquee](https://b24-ui.bx-shef.by/docs/components/marquee/) | 8 | 0 | — |
| [B24Modal](../src/runtime/components/Modal.vue) | [Modal](../test/components/Modal.spec.ts) | 68 / 0 · Vue + Nuxt | [modal](https://b24-ui.bx-shef.by/docs/components/modal/) | 18 | 2 | да |
| [B24ModalDialogClose](../src/runtime/components/ModalDialogClose.vue) | [ModalDialogClose](../test/components/ModalDialogClose.spec.ts) | 4 / 0 · Vue + Nuxt | исходник | — | — | — |
| [B24Navbar](../src/runtime/components/Navbar.vue) | [Navbar](../test/components/Navbar.spec.ts) | 22 / 0 · Vue + Nuxt | [sidebar-layout](https://b24-ui.bx-shef.by/docs/components/sidebar-layout/) | — | — | — |
| [B24NavbarDivider](../src/runtime/components/NavbarDivider.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [sidebar-layout](https://b24-ui.bx-shef.by/docs/components/sidebar-layout/) | — | — | — |
| [B24NavbarSection](../src/runtime/components/NavbarSection.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [sidebar-layout](https://b24-ui.bx-shef.by/docs/components/sidebar-layout/) | — | — | — |
| [B24NavbarSpacer](../src/runtime/components/NavbarSpacer.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [sidebar-layout](https://b24-ui.bx-shef.by/docs/components/sidebar-layout/) | — | — | — |
| [B24NavigationMenu](../src/runtime/components/NavigationMenu.vue) | [NavigationMenu](../test/components/NavigationMenu.spec.ts) | 68 / 0 · Vue + Nuxt | [navigation-menu](https://b24-ui.bx-shef.by/docs/components/navigation-menu/) | 16 | 0 | — |
| [B24OverlayProvider](../src/runtime/components/OverlayProvider.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | исходник | — | — | — |
| [B24Page](../src/runtime/components/Page.vue) | [Page](../test/components/Page.spec.ts) | 16 / 0 · Vue + Nuxt | [page](https://b24-ui.bx-shef.by/docs/components/page/) | 0 | 0 | — |
| [B24PageAnchors](../src/runtime/components/PageAnchors.vue) | [PageAnchors](../test/components/PageAnchors.spec.ts) | 20 / 0 · Vue + Nuxt | [page-anchors](https://b24-ui.bx-shef.by/docs/components/page-anchors/) | 2 | 0 | — |
| [B24PageAside](../src/runtime/components/PageAside.vue) | [PageAside](../test/components/PageAside.spec.ts) | 14 / 0 · Vue + Nuxt | [page-aside](https://b24-ui.bx-shef.by/docs/components/page-aside/) | 0 | 0 | — |
| [B24PageBody](../src/runtime/components/PageBody.vue) | [PageBody](../test/components/PageBody.spec.ts) | 8 / 0 · Vue + Nuxt | [page-body](https://b24-ui.bx-shef.by/docs/components/page-body/) | 0 | 0 | — |
| [B24PageCTA](../src/runtime/components/PageCTA.vue) | [PageCTA](../test/components/PageCTA.spec.ts) | 98 / 0 · Vue + Nuxt | [page-cta](https://b24-ui.bx-shef.by/docs/components/page-cta/) | 7 | 0 | — |
| [B24PageCard](../src/runtime/components/PageCard.vue) | [PageCard](../test/components/PageCard.spec.ts) | 230 / 0 · Vue + Nuxt | [page-card](https://b24-ui.bx-shef.by/docs/components/page-card/) | 11 | 0 | — |
| [B24PageCardGroup](../src/runtime/components/PageCardGroup.vue) | [PageCardGroup](../test/components/PageCardGroup.spec.ts) | 58 / 0 · Vue + Nuxt | [page-card-group](https://b24-ui.bx-shef.by/docs/components/page-card-group/) | 2 | 0 | — |
| [B24PageColumns](../src/runtime/components/PageColumns.vue) | [PageColumns](../test/components/PageColumns.spec.ts) | 14 / 0 · Vue + Nuxt | [page-columns](https://b24-ui.bx-shef.by/docs/components/page-columns/) | 1 | 0 | — |
| [B24PageFeature](../src/runtime/components/PageFeature.vue) | [PageFeature](../test/components/PageFeature.spec.ts) | 34 / 0 · Vue + Nuxt | [page-feature](https://b24-ui.bx-shef.by/docs/components/page-feature/) | 5 | 0 | — |
| [B24PageGrid](../src/runtime/components/PageGrid.vue) | [PageGrid](../test/components/PageGrid.spec.ts) | 8 / 0 · Vue + Nuxt | [page-grid](https://b24-ui.bx-shef.by/docs/components/page-grid/) | 2 | 0 | — |
| [B24PageHeader](../src/runtime/components/PageHeader.vue) | [PageHeader](../test/components/PageHeader.spec.ts) | 28 / 0 · Vue + Nuxt | [page-header](https://b24-ui.bx-shef.by/docs/components/page-header/) | 4 | 0 | — |
| [B24PageHero](../src/runtime/components/PageHero.vue) | [PageHero](../test/components/PageHero.spec.ts) | 48 / 0 · Vue + Nuxt | [page-hero](https://b24-ui.bx-shef.by/docs/components/page-hero/) | 7 | 0 | — |
| [B24PageLinks](../src/runtime/components/PageLinks.vue) | [PageLinks](../test/components/PageLinks.spec.ts) | 22 / 0 · Vue + Nuxt | [page-links](https://b24-ui.bx-shef.by/docs/components/page-links/) | 2 | 0 | — |
| [B24PageList](../src/runtime/components/PageList.vue) | [PageList](../test/components/PageList.spec.ts) | 10 / 0 · Vue + Nuxt | [page-list](https://b24-ui.bx-shef.by/docs/components/page-list/) | 2 | 0 | — |
| [B24PageLogos](../src/runtime/components/PageLogos.vue) | [PageLogos](../test/components/PageLogos.spec.ts) | 20 / 0 · Vue + Nuxt | [page-logos](https://b24-ui.bx-shef.by/docs/components/page-logos/) | 5 | 0 | — |
| [B24PageSection](../src/runtime/components/PageSection.vue) | [PageSection](../test/components/PageSection.spec.ts) | 62 / 0 · Vue + Nuxt | [page-section](https://b24-ui.bx-shef.by/docs/components/page-section/) | 9 | 0 | — |
| [B24Pagination](../src/runtime/components/Pagination.vue) | [Pagination](../test/components/Pagination.spec.ts) | 58 / 0 · Vue + Nuxt | [pagination](https://b24-ui.bx-shef.by/docs/components/pagination/) | 11 | 0 | да |
| [B24PinInput](../src/runtime/components/PinInput.vue) | [PinInput](../test/components/PinInput.spec.ts) | 66 / 0 · Vue + Nuxt | [pin-input](https://b24-ui.bx-shef.by/docs/components/pin-input/) | 16 | 0 | — |
| [B24Popover](../src/runtime/components/Popover.vue) | [Popover](../test/components/Popover.spec.ts) | 32 / 0 · Vue + Nuxt | [popover](https://b24-ui.bx-shef.by/docs/components/popover/) | 14 | 0 | да |
| [B24PricingPlan](../src/runtime/components/PricingPlan.vue) | [PricingPlan](../test/components/PricingPlan.spec.ts) | 126 / 0 · Vue + Nuxt | [pricing-plan](https://b24-ui.bx-shef.by/docs/components/pricing-plan/) | 15 | 0 | — |
| [B24PricingPlans](../src/runtime/components/PricingPlans.vue) | [PricingPlans](../test/components/PricingPlans.spec.ts) | 22 / 0 · Vue + Nuxt | [pricing-plans](https://b24-ui.bx-shef.by/docs/components/pricing-plans/) | 4 | 0 | — |
| [B24PricingTable](../src/runtime/components/PricingTable.vue) | [PricingTable](../test/components/PricingTable.spec.ts) | 32 / 0 · Vue + Nuxt | [pricing-table](https://b24-ui.bx-shef.by/docs/components/pricing-table/) | 3 | 0 | — |
| [B24Progress](../src/runtime/components/Progress.vue) | [Progress](../test/components/Progress.spec.ts) | 46 / 0 · Vue + Nuxt | [progress](https://b24-ui.bx-shef.by/docs/components/progress/) | 10 | 0 | — |
| [B24ProgressGroup](../src/runtime/components/ProgressGroup.vue) | [ProgressGroup](../test/components/ProgressGroup.spec.ts) | 54 / 0 · Vue + Nuxt | [progress-group](https://b24-ui.bx-shef.by/docs/components/progress-group/) | 9 | 0 | — |
| [B24PromoModal](../src/runtime/components/PromoModal.vue) | [PromoModal](../test/components/PromoModal.spec.ts) | 40 / 0 · Vue + Nuxt | [promo-modal](https://b24-ui.bx-shef.by/docs/components/promo-modal/) | 9 | 0 | да |
| [B24RadioGroup](../src/runtime/components/RadioGroup.vue) | [RadioGroup](../test/components/RadioGroup.spec.ts) | 92 / 0 · Vue + Nuxt | [radio-group](https://b24-ui.bx-shef.by/docs/components/radio-group/) | 13 | 0 | да |
| [B24Range](../src/runtime/components/Range.vue) | [Range](../test/components/Range.spec.ts) | 84 / 0 · Vue + Nuxt | [range](https://b24-ui.bx-shef.by/docs/components/range/) | 12 | 0 | да |
| [B24ScrollArea](../src/runtime/components/ScrollArea.vue) | [ScrollArea](../test/components/ScrollArea.spec.ts) | 30 / 0 · Vue + Nuxt | [scroll-area](https://b24-ui.bx-shef.by/docs/components/scroll-area/) | 9 | 2 | — |
| [B24Select](../src/runtime/components/Select.vue) | [Select](../test/components/Select.spec.ts) | 172 / 0 · Vue + Nuxt | [select](https://b24-ui.bx-shef.by/docs/components/select/) | 31 | 3 | да |
| [B24SelectMenu](../src/runtime/components/SelectMenu.vue) | [SelectMenu](../test/components/SelectMenu.spec.ts) | 236 / 0 · Vue + Nuxt | [select-menu](https://b24-ui.bx-shef.by/docs/components/select-menu/) | 37 | 6 | да |
| [B24Separator](../src/runtime/components/Separator.vue) | [Separator](../test/components/Separator.spec.ts) | 38 / 0 · Vue + Nuxt | [separator](https://b24-ui.bx-shef.by/docs/components/separator/) | 9 | 0 | — |
| [B24Sidebar](../src/runtime/components/Sidebar.vue) | [Sidebar](../test/components/Sidebar.spec.ts) | 64 / 0 · Vue + Nuxt | [sidebar](https://b24-ui.bx-shef.by/docs/components/sidebar/) | 14 | 1 | — |
| [B24SidebarBody](../src/runtime/components/SidebarBody.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [sidebar-layout](https://b24-ui.bx-shef.by/docs/components/sidebar-layout/) | — | — | — |
| [B24SidebarFooter](../src/runtime/components/SidebarFooter.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [sidebar-layout](https://b24-ui.bx-shef.by/docs/components/sidebar-layout/) | — | — | — |
| [B24SidebarHeader](../src/runtime/components/SidebarHeader.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [sidebar-layout](https://b24-ui.bx-shef.by/docs/components/sidebar-layout/) | — | — | — |
| [B24SidebarHeading](../src/runtime/components/SidebarHeading.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [sidebar-layout](https://b24-ui.bx-shef.by/docs/components/sidebar-layout/) | — | — | — |
| [B24SidebarLayout](../src/runtime/components/SidebarLayout.vue) | [SidebarLayout](../test/components/SidebarLayout.spec.ts) | 40 / 0 · Vue + Nuxt | [sidebar-layout](https://b24-ui.bx-shef.by/docs/components/sidebar-layout/) | 0 | 0 | — |
| [B24SidebarSection](../src/runtime/components/SidebarSection.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [sidebar-layout](https://b24-ui.bx-shef.by/docs/components/sidebar-layout/) | — | — | — |
| [B24SidebarSpacer](../src/runtime/components/SidebarSpacer.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [sidebar-layout](https://b24-ui.bx-shef.by/docs/components/sidebar-layout/) | — | — | — |
| [B24Skeleton](../src/runtime/components/Skeleton.vue) | [Skeleton](../test/components/Skeleton.spec.ts) | 6 / 0 · Vue + Nuxt | [skeleton](https://b24-ui.bx-shef.by/docs/components/skeleton/) | 3 | 0 | — |
| [B24Slideover](../src/runtime/components/Slideover.vue) | [Slideover](../test/components/Slideover.spec.ts) | 76 / 0 · Vue + Nuxt | [slideover](https://b24-ui.bx-shef.by/docs/components/slideover/) | 17 | 1 | да |
| [B24Splitter](../src/runtime/components/Splitter.vue) | [Splitter](../test/components/Splitter.spec.ts) | 26 / 0 · Vue + Nuxt | [splitter](https://b24-ui.bx-shef.by/docs/components/splitter/) | 6 | 0 | — |
| [B24Stat](../src/runtime/components/Stat.vue) | [Stat](../test/components/Stat.spec.ts) | 32 / 0 · Vue + Nuxt | [stat](https://b24-ui.bx-shef.by/docs/components/stat/) | 4 | 0 | — |
| [B24Stepper](../src/runtime/components/Stepper.vue) | [Stepper](../test/components/Stepper.spec.ts) | 76 / 0 · Vue + Nuxt | [stepper](https://b24-ui.bx-shef.by/docs/components/stepper/) | 10 | 0 | — |
| [B24Switch](../src/runtime/components/Switch.vue) | [Switch](../test/components/Switch.spec.ts) | 70 / 0 · Vue + Nuxt | [switch](https://b24-ui.bx-shef.by/docs/components/switch/) | 10 | 0 | да |
| [B24Table](../src/runtime/components/Table.vue) | [Table](../test/components/Table.spec.ts) | 146 / 0 · Vue + Nuxt | [table](https://b24-ui.bx-shef.by/docs/components/table/) | 28 | 2 | — |
| [B24TableWrapper](../src/runtime/components/TableWrapper.vue) | [TableWrapper](../test/components/TableWrapper.spec.ts) | 26 / 0 · Vue + Nuxt | [table-wrapper](https://b24-ui.bx-shef.by/docs/components/table-wrapper/) | 8 | 0 | — |
| [B24Tabs](../src/runtime/components/Tabs.vue) | [Tabs](../test/components/Tabs.spec.ts) | 48 / 0 · Vue + Nuxt | [tabs](https://b24-ui.bx-shef.by/docs/components/tabs/) | 11 | 0 | да |
| [B24Textarea](../src/runtime/components/Textarea.vue) | [Textarea](../test/components/Textarea.spec.ts) | 102 / 0 · Vue + Nuxt | [textarea](https://b24-ui.bx-shef.by/docs/components/textarea/) | 18 | 0 | да |
| [B24Theme](../src/runtime/components/Theme.vue) | [Theme](../test/components/Theme.spec.ts) | 100 / 0 · Vue + Nuxt | [theme](https://b24-ui.bx-shef.by/docs/components/theme/) | 7 | 1 | — |
| [B24Timeline](../src/runtime/components/Timeline.vue) | [Timeline](../test/components/Timeline.spec.ts) | 90 / 0 · Vue + Nuxt | [timeline](https://b24-ui.bx-shef.by/docs/components/timeline/) | 11 | 0 | — |
| [B24Toast](../src/runtime/components/Toast.vue) | [Toast](../test/components/Toast.spec.ts) | 52 / 0 · Vue + Nuxt | [toast](https://b24-ui.bx-shef.by/docs/components/toast/) | 20 | 0 | да |
| [B24Toaster](../src/runtime/components/Toaster.vue) | [Toast](../test/components/Toast.spec.ts) | 52 / 0 · Vue + Nuxt | исходник | — | — | — |
| [B24Toggle](../src/runtime/components/Toggle.vue) | [Toggle](../test/components/Toggle.spec.ts) | 34 / 0 · Vue + Nuxt | [toggle](https://b24-ui.bx-shef.by/docs/components/toggle/) | 8 | 0 | да |
| [B24ToggleGroup](../src/runtime/components/ToggleGroup.vue) | [ToggleGroup](../test/components/ToggleGroup.spec.ts) | 56 / 0 · Vue + Nuxt | [toggle-group](https://b24-ui.bx-shef.by/docs/components/toggle-group/) | 11 | 0 | — |
| [B24Tooltip](../src/runtime/components/Tooltip.vue) | [Tooltip](../test/components/Tooltip.spec.ts) | 26 / 0 · Vue + Nuxt | [tooltip](https://b24-ui.bx-shef.by/docs/components/tooltip/) | 10 | 0 | да |
| [B24Tree](../src/runtime/components/Tree.vue) | [Tree](../test/components/Tree.spec.ts) | 80 / 0 · Vue + Nuxt | [tree](https://b24-ui.bx-shef.by/docs/components/tree/) | 17 | 0 | — |
| [B24User](../src/runtime/components/User.vue) | [User](../test/components/User.spec.ts) | 62 / 0 · Vue + Nuxt | [user](https://b24-ui.bx-shef.by/docs/components/user/) | 8 | 0 | — |
| [ProseA](../src/runtime/components/prose/A.vue) | [prose/UnsafeComponent](../test/components/prose/UnsafeComponent.spec.ts) | 80 / 0 · Vue + Nuxt | [headers-and-text](https://b24-ui.bx-shef.by/docs/typography/headers-and-text/) | — | — | — |
| [ProseAccordion](../src/runtime/components/prose/Accordion.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [accordion](https://b24-ui.bx-shef.by/docs/typography/accordion/) | — | — | — |
| [ProseAccordionItem](../src/runtime/components/prose/AccordionItem.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [accordion](https://b24-ui.bx-shef.by/docs/typography/accordion/) | — | — | — |
| [ProseBadge](../src/runtime/components/prose/Badge.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [badge](https://b24-ui.bx-shef.by/docs/typography/badge/) | — | — | — |
| [ProseBlockquote](../src/runtime/components/prose/Blockquote.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [headers-and-text](https://b24-ui.bx-shef.by/docs/typography/headers-and-text/) | — | — | — |
| [ProseCallout](../src/runtime/components/prose/Callout.vue) | [prose/Callout](../test/components/prose/Callout.spec.ts) | 10 / 0 · Vue + Nuxt | [callout](https://b24-ui.bx-shef.by/docs/typography/callout/) | — | — | — |
| [ProseCard](../src/runtime/components/prose/Card.vue) | [prose/Card](../test/components/prose/Card.spec.ts) | 6 / 0 · Vue + Nuxt | [card](https://b24-ui.bx-shef.by/docs/typography/card/) | — | — | — |
| [ProseCardGroup](../src/runtime/components/prose/CardGroup.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [card-group](https://b24-ui.bx-shef.by/docs/typography/card-group/) | — | — | — |
| [ProseCaution](../src/runtime/components/prose/callout/Caution.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [callout](https://b24-ui.bx-shef.by/docs/typography/callout/) | — | — | — |
| [ProseCode](../src/runtime/components/prose/Code.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [code](https://b24-ui.bx-shef.by/docs/typography/code/) | — | — | — |
| [ProseCodeCollapse](../src/runtime/components/prose/CodeCollapse.vue) | [prose/CodeCollapse](../test/components/prose/CodeCollapse.spec.ts) | 6 / 0 · Vue + Nuxt | [code-collapse](https://b24-ui.bx-shef.by/docs/typography/code-collapse/) | — | — | — |
| [ProseCodeGroup](../src/runtime/components/prose/CodeGroup.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [code-group](https://b24-ui.bx-shef.by/docs/typography/code-group/) | — | — | — |
| [ProseCodeIcon](../src/runtime/components/prose/CodeIcon.vue) | [ProsePre](../test/components/ProsePre.spec.ts) | 14 / 0 · Vue + Nuxt | [code](https://b24-ui.bx-shef.by/docs/typography/code/) | — | — | — |
| [ProseCodePreview](../src/runtime/components/prose/CodePreview.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [code-preview](https://b24-ui.bx-shef.by/docs/typography/code-preview/) | — | — | — |
| [ProseCodeTree](../src/runtime/components/prose/CodeTree.vue) | [prose/CodeTree](../test/components/prose/CodeTree.spec.ts) | 30 / 0 · Vue + Nuxt | [code-tree](https://b24-ui.bx-shef.by/docs/typography/code-tree/) | — | — | — |
| [ProseCollapsible](../src/runtime/components/prose/Collapsible.vue) | [prose/Collapsible](../test/components/prose/Collapsible.spec.ts) | 6 / 0 · Vue + Nuxt | [collapsible](https://b24-ui.bx-shef.by/docs/typography/collapsible/) | — | — | — |
| [ProseEm](../src/runtime/components/prose/Em.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [headers-and-text](https://b24-ui.bx-shef.by/docs/typography/headers-and-text/) | — | — | — |
| [ProseField](../src/runtime/components/prose/Field.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [field](https://b24-ui.bx-shef.by/docs/typography/field/) | — | — | — |
| [ProseFieldGroup](../src/runtime/components/prose/FieldGroup.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [field-group](https://b24-ui.bx-shef.by/docs/typography/field-group/) | — | — | — |
| [ProseH1](../src/runtime/components/prose/H1.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [headers-and-text](https://b24-ui.bx-shef.by/docs/typography/headers-and-text/) | — | — | — |
| [ProseH2](../src/runtime/components/prose/H2.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [headers-and-text](https://b24-ui.bx-shef.by/docs/typography/headers-and-text/) | — | — | — |
| [ProseH3](../src/runtime/components/prose/H3.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [headers-and-text](https://b24-ui.bx-shef.by/docs/typography/headers-and-text/) | — | — | — |
| [ProseH4](../src/runtime/components/prose/H4.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [headers-and-text](https://b24-ui.bx-shef.by/docs/typography/headers-and-text/) | — | — | — |
| [ProseH5](../src/runtime/components/prose/H5.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [headers-and-text](https://b24-ui.bx-shef.by/docs/typography/headers-and-text/) | — | — | — |
| [ProseH6](../src/runtime/components/prose/H6.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [headers-and-text](https://b24-ui.bx-shef.by/docs/typography/headers-and-text/) | — | — | — |
| [ProseHr](../src/runtime/components/prose/Hr.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [headers-and-text](https://b24-ui.bx-shef.by/docs/typography/headers-and-text/) | — | — | — |
| [ProseIcon](../src/runtime/components/prose/Icon.vue) | [prose/Icon](../test/components/prose/Icon.spec.ts) | 8 / 0 · Vue + Nuxt | [icon](https://b24-ui.bx-shef.by/docs/typography/icon/) | — | — | — |
| [ProseImg](../src/runtime/components/prose/Img.vue) | [prose/Img](../test/components/prose/Img.spec.ts) | 6 / 0 · Nuxt | [images-and-embeds](https://b24-ui.bx-shef.by/docs/typography/images-and-embeds/) | — | — | — |
| [ProseKbd](../src/runtime/components/prose/Kbd.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [kbd](https://b24-ui.bx-shef.by/docs/typography/kbd/) | — | — | — |
| [ProseLi](../src/runtime/components/prose/Li.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [lists-and-tables](https://b24-ui.bx-shef.by/docs/typography/lists-and-tables/) | — | — | — |
| [ProseNote](../src/runtime/components/prose/callout/Note.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [callout](https://b24-ui.bx-shef.by/docs/typography/callout/) | — | — | — |
| [ProseOl](../src/runtime/components/prose/Ol.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [lists-and-tables](https://b24-ui.bx-shef.by/docs/typography/lists-and-tables/) | — | — | — |
| [ProseP](../src/runtime/components/prose/P.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [headers-and-text](https://b24-ui.bx-shef.by/docs/typography/headers-and-text/) | — | — | — |
| [ProsePre](../src/runtime/components/prose/Pre.vue) | [ProsePre](../test/components/ProsePre.spec.ts) | 14 / 0 · Vue + Nuxt | [code](https://b24-ui.bx-shef.by/docs/typography/code/) | — | — | — |
| [ProsePrompt](../src/runtime/components/prose/Prompt.vue) | [ProsePrompt](../test/components/ProsePrompt.spec.ts) | 18 / 0 · Vue + Nuxt | [prompt](https://b24-ui.bx-shef.by/docs/typography/prompt/) | — | — | — |
| [ProseScript](../src/runtime/components/prose/Script.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | исходник | — | — | — |
| [ProseSteps](../src/runtime/components/prose/Steps.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [steps](https://b24-ui.bx-shef.by/docs/typography/steps/) | — | — | — |
| [ProseStrong](../src/runtime/components/prose/Strong.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [headers-and-text](https://b24-ui.bx-shef.by/docs/typography/headers-and-text/) | — | — | — |
| [ProseTable](../src/runtime/components/prose/Table.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [lists-and-tables](https://b24-ui.bx-shef.by/docs/typography/lists-and-tables/) | — | — | — |
| [ProseTabs](../src/runtime/components/prose/Tabs.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [tabs](https://b24-ui.bx-shef.by/docs/typography/tabs/) | — | — | — |
| [ProseTabsItem](../src/runtime/components/prose/TabsItem.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [tabs](https://b24-ui.bx-shef.by/docs/typography/tabs/) | — | — | — |
| [ProseTbody](../src/runtime/components/prose/Tbody.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [lists-and-tables](https://b24-ui.bx-shef.by/docs/typography/lists-and-tables/) | — | — | — |
| [ProseTd](../src/runtime/components/prose/Td.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [lists-and-tables](https://b24-ui.bx-shef.by/docs/typography/lists-and-tables/) | — | — | — |
| [ProseTh](../src/runtime/components/prose/Th.vue) | [prose/Th](../test/components/prose/Th.spec.ts) | 6 / 0 · Vue + Nuxt | [lists-and-tables](https://b24-ui.bx-shef.by/docs/typography/lists-and-tables/) | — | — | — |
| [ProseThead](../src/runtime/components/prose/Thead.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [lists-and-tables](https://b24-ui.bx-shef.by/docs/typography/lists-and-tables/) | — | — | — |
| [ProseTip](../src/runtime/components/prose/callout/Tip.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [callout](https://b24-ui.bx-shef.by/docs/typography/callout/) | — | — | — |
| [ProseTr](../src/runtime/components/prose/Tr.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [lists-and-tables](https://b24-ui.bx-shef.by/docs/typography/lists-and-tables/) | — | — | — |
| [ProseUl](../src/runtime/components/prose/Ul.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [lists-and-tables](https://b24-ui.bx-shef.by/docs/typography/lists-and-tables/) | — | — | — |
| [ProseWarning](../src/runtime/components/prose/callout/Warning.vue) | [LibraryComposition](../test/components/LibraryComposition.spec.ts) | 112 / 0 · Vue + Nuxt | [callout](https://b24-ui.bx-shef.by/docs/typography/callout/) | — | — | — |

## Приёмка изменений Play

1. Проверьте ссылки, изоляцию и файловые операции через `pnpm exec vitest run test/utils/play-*.spec.ts test/utils/live-form.spec.ts`.
2. После сборки Play выполните `node tools/play-air.mjs`. Проверьте действия, ошибки, фокус и отмену в мобильном и десктопном режиме.
3. После CI и обновления сайта проверьте версию сборки. Для `node tools/play-release-check.mjs` задайте PLAY_MEETING_URL с примером встречи и только после проверки его кода PLAY_TRUST_REVIEWED_SOURCE=yes. Проверьте редактор и отсутствие маршрутов AI Play.
4. Повторите [задачи MCP](../skills/b24-ui-air/references/tasks.md), сверив образцы, API и шаги проверки. Фактическое поведение интерфейса проверяйте в приложении.
