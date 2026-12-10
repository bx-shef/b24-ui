# LOG — эксперимент, ветка B (MCP + Skills)

Сырые ответы MCP лежат рядом: `.mcp_*.json` (UI), `.sdk_*.json` (SDK), `.p_*.json` (промпты), `.tmp_*` (списки).
Размер — байты ответа JSON-RPC целиком.

## (a) Вызовы MCP

### UI MCP — https://b24-ui.bx-shef.by/mcp

| # | Что | Аргументы | Байт | Вердикт |
|---|---|---|---|---|
| 1 | tools/list | — | 14157 | достаточно |
| 2 | prompts/list | — | 3354 | достаточно; в списке остаётся устаревший `b24-ui-plan-mock-template` («Устарело: используйте b24-ui-plan-template-adaptation») |
| 3 | resources/list | — | 1204 | достаточно (ресурсы не читал — дублируют инструменты) |
| 4 | b24-ui-list-templates | framework=vue | 4998 | достаточно для выбора: id, repository, revision, `uiVersion: "2.20.0"`, демо. Нет состава файлов и списка страниц — пришлось клонировать |
| 5 | prompt b24-ui-setup-project-with-template | projectType, framework=vue, templateId=dashboard-vue, environment="bitrix24 frame app" | 259 | ошибка -32602: `environment` — перечисление (vibecode/cowork/codex/claude-code/local/chat); в prompts/list оно описано свободным текстом, enum виден только из ошибки |
| 6 | то же без environment | | 6847 | достаточно: репозиторий, «бери исходники ровно на ней, не на main», команды. Требует «Node.js 24» (здесь Node 22 — сборка прошла) и «сначала задай вопросы… дождись ответов» — в автономном прогоне неисполнимо |
| 7 | prompt b24-ui-plan-template-adaptation | templateId=dashboard-vue, useCase | 4019 | достаточно как чек-лист; содержательно повторяет №6 |
| 8 | b24-ui-list-examples | — | 14631 | достаточно; нашёл `DrawerResponsiveExample` |
| 9 | b24-ui-search-components | search=chart | 2344 | достаточно: Chart и BarList существуют |
| 10 | b24-ui-search-documentation | search=responsive | 167 | НЕДОСТАТОЧНО: `"pages": [], "total": 0`, хотя есть пример DrawerResponsiveExample и useDevice |
| 11 | b24-ui-search-documentation | search="color mode" | 3724 | достаточно; в выдаче мусорная запись `/…/color-mode/.navigation/` с пустым title |
| 12 | b24-ui-get-example | DrawerResponsiveExample | 1494 | достаточно — это и есть адаптивный приём: `B24Modal v-if="!screen.isMobile"` / `B24Drawer v-else` + `createReusableTemplate` |
| 13 | b24-ui-get-component | Drawer, sections=[usage] | 950 | НЕДОСТАТОЧНО: вернулись только заголовок и описание, раздела «Использование» нет |
| 14 | b24-ui-get-component | Chart, sections=[usage] | 1081 | НЕДОСТАТОЧНО: то же (у Chart раздел называется «Использование `2.15+`») |
| 15 | b24-ui-get-component | Chart (целиком) | 32367 | достаточно, но дорого; отсюда — «TanStack Charts — необязательная peer-зависимость, сначала установите её» |
| 16 | b24-ui-get-component-metadata | Chart | 8340 | достаточно |
| 17 | b24-ui-get-documentation-page | /docs/getting-started/integrations/color-mode/vue/ | 9503 | достаточно (опции плагина Vite, ColorModeButton) |
| 18 | b24-ui-search-documentation | search=icons | 2092 | достаточно; заодно нашёлся рецепт «Таблица сделок CRM» |
| 19 | b24-ui-search-documentation | search=installation | 1386 | достаточно |
| 20 | b24-ui-get-documentation-page | /docs/getting-started/integrations/icons/vue/ | 8467 | достаточно и решающе: для Vue нужен `addCollection(bx24)` из `@iconify/vue` |
| 21 | b24-ui-get-documentation-page | /docs/getting-started/installation/vue/ | 27114 | УСТАРЕЛО в части шаблонов: `git clone https://github.com/bitrix24/templates-dashboard-vue.git` — каталог (№4) даёт `bx-shef/b24-ui-template-dashboard-vue`. Остальное достаточно, но страница втрое больше нужного (Laravel/AdonisJS) |
| 22 | b24-ui-get-documentation-page | /docs/getting-started/recipes/crm-deals-table/ | 6939 | достаточно, ПРОТИВОРЕЧИТ SDK MCP: берёт `crm.deal.list`, рецепт SDK — `crm.item.list`; и не упоминает `addCollection` («иконки идут вместе с b24-ui») |
| 23–34 | b24-ui-get-component-metadata | Modal, Drawer, Slideover, DashboardNavbar, DashboardPanel, FieldGroup, Select, InputNumber, Table, ColorModeButton, PageCard, Badge | 7596, 11468, 7490, 3263, 2569, 1611, 14501, 11767, 26772, 7876, 5737, 4838 | достаточно; у Table в slots нет динамических `#<column>-cell` (они описаны только в Skill) |
| 35–39 | b24-ui-search-icons | «сделка», «деньги», «график», «кубок», «ответственный» (limit 6) | 2787, 2135, 4270, 265, 281 | первые три — достаточно; «кубок» и «ответственный» — `total: 0`; «сделка» не вернула `i-bx24-crm-deal`, который есть (№40) и стоит в рецепте №22 |
| 40 | b24-ui-get-icon | i-bx24-crm-deal | 3660 | достаточно |
| 41 | b24-ui-search-composables | useDevice | 579 | достаточно |
| 42 | b24-ui-get-documentation-page | /docs/composables/use-device/ | 7355 | достаточно: `screen.xs` — «Ширина < 640px», `screen.isMobile` — «< 768px». Внутри страницы два стиля: `screen.isMobile` и `screen.value.current`. «автоматически импортируется в Nuxt» — про Vue не сказано (работает и там) |
| 43 | b24-ui-get-example | ModalFooterSlotExample | ~900 | достаточно |

### SDK MCP — https://b24-js-sdk.bx-shef.by/mcp

| # | Что | Аргументы | Байт | Вердикт |
|---|---|---|---|---|
| 44 | tools/list, prompts/list, resources/list | — | 4001, 1195, 50 | достаточно (ресурсов нет) |
| 45 | b24-jssdk-get-documentation-page | /docs/examples/mock-then-portal | 9785 | достаточно и решающе: `DealSource`, `window.parent !== window`, «`initializeB24Frame()` вне фрейма завершается отказом» |
| 46 | b24-jssdk-search-documentation | «приложение открыто не во фрейме проверка iframe» | 4857 | достаточно (ссылки на frame-app-skeleton; не открывал) |
| 47 | b24-jssdk-search-documentation | «batchByChunk crm.item.update» | 3222 | достаточно как подтверждение; форму вызова взял из Skill |

Итого MCP: ~296 КБ получено, в контекст попало ~115 КБ (метаданные и длинные страницы читал срезами).

## Skills

- `b24-ui/skills/b24-ui-nuxt/SKILL.md` (16 КБ) целиком; по таблице выбора — conventions, dashboard, icons целиком (30 КБ); срезы component-selection, overlays, forms, data-tables, design-system (~25 КБ).
- `b24-js-sdk/skills/`: b24jssdk-core (~20 КБ прочитано), b24jssdk-rest (~35 КБ срезами). frame-ui, helpers, filtering, recipes, vibecode — только описания.
- Итого Skills в контексте: ~130 КБ.

## (b) Расхождения Skill ↔ MCP ↔ пакет

1. **Иконки во Vue.** Skill SKILL.md: «иконки не импортируются. Коллекцию ставит сам b24-ui»; icons.md: «отдельно ставить ничего не нужно». MCP (icons/vue): «Коллекцию нужно зарегистрировать один раз при старте приложения: `addCollection(bx24)`». Шаблон dashboard-vue делает именно `addCollection`. Сделал по MCP; без регистрации не проверял (обязательность не подтверждена опытом).
2. **Версия коллекции.** MCP отвечает `"iconVersion": "0.7.0"`, с b24ui 2.21.0 ставится `@bxshefby/icons-json@0.6.0`. Все 12 моих имён в 0.6.0 есть (сборка шаблонным скриптом падает на неизвестном имени), но поиск может вернуть иконку, которой в установленной версии нет.
3. **Цветовая схема.** Skill conventions.md: `import { useColorMode } from '#imports'`, `colorMode.preference = …`, `ClientOnly` — это Nuxt. MCP для Vue: `from '@bxshefby/b24ui-nuxt/composables'`, `colorMode.value = …`. Не понадобилось: взял `B24ColorModeButton`.
4. **Шаблоны.** SKILL.md: читайте каталог (`b24-ui-list-templates`), репозиторий `bx-shef/...` на ревизии. Тот же Skill, conventions.md «Официальные шаблоны»: `git clone https://github.com/bitrix24/templates-dashboard.git`. MCP installation/vue: `github.com/bitrix24/templates-dashboard-vue.git`. Три разных адреса.
5. **Шаблон ↔ задача.** Каталог: `uiVersion: "2.20.0"`, задача — 2.21.0. Шаблон на 2.20.0 ставит `<B24Badge variant="subtle">`, а в метаданных Badge 2.21.0 пропса `variant` нет (не проверял сборкой — Badge из шаблона не брал).
6. **REST-метод списка сделок.** UI-рецепт — `crm.deal.list` (idKey 'ID'), SDK-рецепт и Skill — `crm.item.list` (idKey 'id', customKeyForResult 'items'). Взял `crm.item.list`.
7. **Порог «телефон».** Пример MCP — `screen.isMobile` (< 768px), задача — ≤ 640px. Взял `screen.xs` (< 640px): ровно при 640px остаётся Modal.
8. **Skill → llms.txt.** SKILL.md первым источником API называет `https://b24-ui.bx-shef.by/llms.txt`; по условию эксперимента не открывал, MCP хватило.

## (c) Неверные API из-за MCP/Skill

Не было: сборка и vue-tsc прошли с первого запуска. Две правки вёрстки не от неверных сведений, а от их отсутствия:

- `class="w-full"` у `B24Select` не растягивает поле (в Skill forms.md у Select класса нет, у Input — есть). Причину нашёл в `node_modules/.b24ui-nuxt/b24ui/select.ts` (root — `inline-flex`), как велит правило 3 SKILL.md → `:b24ui="{ root: 'w-full' }"`.
- Карточки в `#body` у `B24DashboardPanel` сжимались, график обрезался (ось X пропадала). Тело панели — `flex flex-col … overflow-y-auto` (`dashboard-panel.ts`), а у Card `overflow-hidden` → нужен `shrink-0`. Ни Skill (dashboard.md), ни MCP об этом не говорят.
- Иконка в `B24DashboardNavbar` в тёмной теме была не видна (у слота `icon` нет цвета) → `:b24ui="{ icon: 'text-label' }"`.

Чтение node_modules: только три сгенерированных файла темы (`select.ts`, `dashboard-panel.ts`, `card.ts`, `dashboard-navbar.ts` — grep по слотам), по прямому указанию Skill. Исходники пакетов не открывал.

## (d) Сбои сборки и проверки типов

- `npm run build`: 0 сбоев (4 запуска).
- `vue-tsc --noEmit`: 0 сбоев (3 запуска; проверено, что в программу входят 6 файлов src).
- Playwright: 1 ложный прогон — порт 4173 был занят чужим приложением (другая ветка эксперимента), перешёл на 4317.

## (e) «Mock First» и устаревшие советы

- Обязательного «Mock First» нет. Skill: «Тестовые данные — допустимый приём, а не обязательный этап»; MCP-промпты — то же, пункт 4; рецепт SDK: «Это приём по желанию, а не обязательный шаг».
- Следы: промпт `b24-ui-plan-mock-template` (помечен устаревшим, но выдаётся); в шаблоне `src/main.ts` — маршрут `{ path: '/mock-first', redirect: '/' }`.
- Устаревшее: адреса `github.com/bitrix24/templates-dashboard*.git` в Skill conventions.md и на странице MCP installation/vue; `@bitrix24/b24icons-vue` упоминается только как путь миграции.

## Шаблон

Клонирован `bx-shef/b24-ui-template-dashboard-vue` на `2e4db09a63b8241a616356415ec0ca7288d5162a` в `_template/` (проверка `find . -maxdepth 1 -name '*:*'` — пусто). Взято: `tsconfig.json`, сборка выборки иконок в `vite.config.ts`, порядок `main.ts`, приёмы HomeStats (PageGrid + PageCard), HomeChart (B24Chart), CustomersAddModal (Form + zod). Не взято: 4 страницы, боковое меню, почта, настройки, templateRuntime — для одной страницы «целиком и адаптируй» означало бы в основном удалять.

## Что не проверено

- Портальная ветка (`createPortalSource`) не запускалась: портала нет. Параметры `crm.status.list` (`filter: { ENTITY_ID: 'DEAL_STAGE' }`, поле `SEMANTICS`) и `user.get` (`filter: { ID: [...] }`) написаны без сверки с MCP/документацией REST; `crm.item.list/add/update` — по рецептам SDK.
- Форма ответа `batchByChunk` при частичных сбоях — по Skill, без прогона.
