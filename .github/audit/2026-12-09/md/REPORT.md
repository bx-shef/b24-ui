# Аудит Markdown-версий документации B24 UI и B24 JS SDK

> Дата замера: 2026-12-09. Только GET публичных страниц и чтение MCP (tools/list, tools/call), не больше 4 запросов одновременно; GitHub не трогали.
> Скрипты и данные — в этой папке, перезапуск: `./run_all.sh` (ответы лежат в `cache/`, для повторной загрузки — удалить `cache/`).

## Как устроены Markdown-адреса

- Правило (исходник: `docs/server/routes/raw/[...slug].md.get.ts` и `docs/server/plugins/llms.ts` в обоих репозиториях): `md = <сайт>/raw<путь HTML без завершающего слэша>.md`; главная — `/raw/index.md`.
- `/docs/<путь>.md` и заголовок `Accept: text/markdown` на живых сайтах Markdown не отдают (404 и HTML соответственно) — эти правила в `docs/modules/md-rewrite.ts` включаются только для сборки под Vercel.
- MCP: `b24-ui-get-documentation-page` и `b24-jssdk-get-documentation-page` отдают тот же текст, что `/raw/...md` (SDK — байт в байт, UI — плюс три строки шапки).

## Покрытие (routes.csv)

| | B24 UI | B24 JS SDK |
| --- | --- | --- |
| страниц в реестре (sitemap ∪ llms.txt ∪ docs/content) | 206 | 100 |
| HTML 200 | 205 | 100 |
| Markdown есть и это не заглушка «не найдено» | 205 | 99 |
| в llms.txt | 202 | 97 |
| в sitemap.xml | 205 | 100 |
| MCP отдаёт страницу (все `/docs/**`) | 201 из 201 | 98 из 98 |

Без Markdown-версии: SDK `/request` (форма, 404 на `/raw/request.md`). UI `/mcp` — не страница (адрес MCP, GET → 405), но llms.txt ссылается на `/raw/mcp.md`. Главные, `/templates`, `/showcase`, `/vibecoding` Markdown имеют, в llms.txt их нет. SDK `/docs/examples` есть в Markdown и sitemap, но нет ни в llms.txt, ни в llms-full.txt (остальные 97 страниц `/docs/**` SDK в llms-full есть).

Паритет HTML ↔ Markdown посчитан по **всем** парам (UI 205, SDK 99), не по выборке — `parity.json`, `parity.md`.

| проверка | B24 UI | B24 JS SDK |
| --- | --- | --- |
| H1 совпадает | 203 из 205 | 98 из 99 |
| набор H1–H3 совпадает | 200 из 205 | 97 из 99 |
| число блоков кода сходится (с поправкой на API и тему) | 169 из 205 | 95 из 99 |
| разделы API: пропсы / слоты / события / тема есть в обоих | 141 / 125 / 63 / 133 из тех же чисел в HTML | — |
| число пропсов равно | 113 из 141 (в 28 в Markdown больше, меньше — нигде) | — |
| слоты / события равны | 124 из 125 / 63 из 63 | — |
| внутренних ссылок из Markdown и llms.txt проверено | 329 уникальных адресов на оба сайта, 320 отвечают 200 | |

## Подтверждённые дефекты

### P1

**1. Вариант кода для Vue есть только в HTML (B24 UI).**
В HTML у примеров со `<script setup>` два варианта: Nuxt и Vue (`import { ref } from 'vue'`). В Markdown, llms-full.txt и MCP — только Nuxt (`const open = ref(false)` без импорта). Замер: 623 варианта Vue на 100 страницах HTML, во всём Markdown 11 меток `**Vue:**` на 7 страницах (`parity.json` → `framework.html_vue_code_variants`, `md_vue_label`); `modal.md` — 6 против 0; `mcp_dump/ui__component__Modal.md` — 0 строк `import { ref } from 'vue'`. Плагин Vite автоимпортирует только композаблы библиотеки (`/home/user/bx-shef/b24-ui/src/plugins/auto-import.ts:20-27`), то есть код из Markdown в чистом Vue не соберётся без ручных импортов (вывод по исходнику, не запускали).
Причина: `/home/user/bx-shef/b24-ui/docs/server/utils/transformMDC.ts:416-445, 509-522` кладёт в Markdown исходный код примера, а `addVueImports` вызывается только в браузерных компонентах (`docs/app/components/content/ComponentExampleBody.vue:132`, `ComponentCodeBody.vue:401`).
Что сделать: в `transformMDC` вызывать тот же `addVueImports` и выдавать второй блок с меткой `**Vue:**`, как уже сделано для `framework-only`.

**2. HTML-таблица внутри примера кода превращается в Markdown-таблицу (B24 UI).**
`https://b24-ui.bx-shef.by/raw/docs/components/table-wrapper.md` — все 8 примеров: внутри ```` ```vue ```` вместо `<table>…</table>` стоит `| # | Компания | …` (строки 16, 35, 61, 92, 118, 140, 164, 244). То же в `slideover.md:440` и `typography/collapsible.md:14`. Страница TableWrapper для агента бесполезна: компонент оборачивает именно `<table>`. В HTML код цел.
Причина: `/home/user/bx-shef/b24-ui/docs/server/utils/clearMD.ts:62` (вызов — строка 144) — `convertHtmlTablesToMarkdown` работает по всему тексту, включая блоки кода (остальные чистки идут через `outsideCode`, эта — нет).
Что сделать: вызывать её через `outsideCode`.

**3. llms-full.txt B24 UI испорчен с раздела Table до конца файла.**
Та же функция в `llms-full.txt` захватывает текст от строчного кода `` `<table>` `` в заметке раздела Table до первого `</table>` в примере TableWrapper. Итог: заголовка `# TableWrapper` в файле нет (из 201 страницы `/docs/**` это единственная без раздела; хвост приклеен к Table: 147 571 байт против 133 717 у `table.md`); с позиции 2 279 591 из 2 611 813 символов (последние 12,7 % файла, разделы Tabs … ProseTabs, 45 заголовков H1) отступы в коде схлопнуты до одного пробела — 180 блоков `<template>` (целых 1310). Пример: раздел Toast в llms-full — 0 разбираемых пропсов против 16 в `toast.md` (`channels.csv`, `llms_full_props`).
Причина: `/home/user/bx-shef/b24-ui/docs/server/plugins/llms.ts:37-41` применяет `clearMD` ко всему файлу; после захвата чётность ограждений ``` сбивается, и `cleanSpaces` чистит код вместо текста.
Что сделать: исправление п. 2 плюс чистить каждый документ отдельно (хук `content:llms:generate:document`), а не весь файл.

**4. Мусор атрибутов в тексте (B24 JS SDK, все каналы).**
После строчного кода и ссылок остаётся `{className="language-ts-type shiki shiki-themes material-theme-lighter material-theme material-theme-palenight" language="ts-type" style=""}` и `{rel="[\"nofollow\"]"}`: 758 строк на 84 из 99 страниц (`parity.json` → `garbage.attr_leak`; пример — `/raw/docs/actions/call.md:15,19,23`). MCP отдаёт то же. В llms-full: 254 `{rel=` у SDK и 370 у UI (в raw-страницах UI этого нет).
Причина: `/home/user/bx-shef/b24-js-sdk/docs/server/utils/clearMD.ts` — `clearLangTsType` ищет только `lang="ts-type"`, а после `stringify` атрибут называется `language=`/`className=`; `rel` у внешних ссылок не снимается нигде.
Что сделать: в `transformMDC` убирать атрибуты у `code` и `a` до `stringify`.

**5. Открывающее ограждение кода приклеено к пункту списка (B24 JS SDK).**
`…с основным пулом:```ts` в одной строке: `/raw/docs/tools/limiters.md:662`, `/raw/docs/getting-started/migration/from-bitrix24.md:37,45`, `/raw/docs/examples/bulk-update-deals.md:20`. Разборщик CommonMark считает закрывающее ограждение открывающим: в `limiters.md` заголовок «Рекомендации по использованию» и три пункта списка попадают внутрь кода (`parity.json`: `headings_only_html`, блоков кода 29 в HTML против 28).
Причина: в исходнике блок кода вложен в пункт списка с отступом (`/home/user/bx-shef/b24-js-sdk/docs/content/docs/4.tools/77.limiters.md:684-686`); `stringify` из minimark не ставит перевод строки перед `pre` внутри `li`.
Что сделать: в `transformMDC` выносить `pre` из `li` в отдельный узел или вставлять перевод строки в `clearMD`.

**6. Несуществующая Markdown-страница отвечает 200 (B24 UI).**
`https://b24-ui.bx-shef.by/raw/docs/nonexistent-xyz.md` → 200 `text/markdown`, тело «Page Not Found». SDK на то же отвечает 404. Из-за этого три битые ссылки выглядят рабочими: `/raw/mcp.md` (из llms.txt, раздел «MCP Server»), `/raw/docs/getting-started/integrations/color-mode.md` и `…/i18n.md` (из `/raw/docs/getting-started.md:73-74`; HTML там 307 на `/nuxt/`). Доказательство — `links.csv`, столбец `soft_404`.
Причина: `/home/user/bx-shef/b24-ui/docs/server/routes/raw/[...slug].md.get.ts:16-19, 36-39` — нет `setResponseStatus(event, 404)`; ссылку на `/raw/mcp.md` делает `transformRawLink` в `docs/server/plugins/llms.ts:19-26`, он переписывает и раздел MCP (в SDK этот раздел исключён).
Что сделать: вернуть 404; раздел «MCP Server» не переписывать; ссылки на разделы с вариантами вести на `/nuxt.md`.

### P2

**7. Пустой `<pages-list>` на обзорных страницах (B24 JS SDK).** В `/raw/docs/actions.md`, `/raw/docs/entry-points.md`, `/raw/docs/tools.md` 13 раз стоит `<pages-list category="…" section="…"></pages-list>` вместо списка дочерних страниц, который есть в HTML; там же `<recipe-catalog>` в `/raw/docs/examples.md:41`. Причина: в `/home/user/bx-shef/b24-js-sdk/docs/server/utils/transformMDC.ts` нет обработчика `pages-list` (в UI аналог `components-list` есть, строка 678).

**8. Остатки разметки в Markdown B24 UI** (33 страницы, `parity.json` → `garbage`): `<kbd value="O">` + перенос + `> </kbd>` — 17 страниц (`modal.md:271-272`); `<component-changelog>` — `chart.md:1162`, `progress-group.md:506`, `splitter.md:368`; `<b24-color-mode-select size="sm">` — `color-mode-avatar.md:23`, `color-mode-image.md:27`; `<span className="text-description">` — `table.md:475` и ещё 25 строк; `#code` — `typography/field-group.md:34`; HTML подсветки (`<span class=sKnfE>`, `<pre className=…code=```vue`) — `typography/code.md:215-221`. Причина: в `transformMDC.ts` нет обработчиков `kbd`, `component-changelog` (закомментирован, строка 525), `span`.

**9. Ссылка с кавычкой-ёлочкой в адресе.** `https://b24-ui.bx-shef.by/llms.txt%C2%BB` и `…/llms-full.txt%C2%BB` → 404: `/raw/docs/getting-started/ai/llms-txt.md:67-68` (UI) и `:65-66` (SDK). Причина: голый URL перед `»` в `docs/content/docs/1.getting-started/7.ai/2.llms-txt.md` обоих репозиториев.

**10. Ссылки, которые работают только в HTML (B24 UI).** `> See: /docs/…/` в заметках — 84 раза на 61 странице (не raw-адрес и не Markdown-ссылка); якоря вида `#with-custom-slot` — 94 на 30 страницах: в Markdown заголовки русские, английских `id` нет; `[…](/templates/)`, `[…](/sitemap.md)` — относительные от корня (отвечают 200).

**11. Состав пропсов расходится на 28 страницах B24 UI.** В Markdown больше, чем в таблице HTML: Button 56 против 32, User 42 против 11, поля формы +6–7 (`form`, `formaction`, …). В Markdown ничего не потеряно. В интерфейсе событий ключи с двоеточием без кавычек (`after:leave: (payload: []) => void;`, `modal.md:824`) — это не TypeScript. Причина: `compactProps`/`generateTSInterface` в `transformMDC.ts:446-507` и таблица HTML (`ComponentPropsBody.vue`) фильтруют по-разному.

**12. Сгенерированные примеры в Markdown не совпадают с HTML дословно.** 467 из 1787 сравнённых блоков кода UI без точного двойника в HTML. Просмотрено 5: двойные кавычки вместо одинарных, лишние пропсы со значениями по умолчанию (`:use-clock="false"`, `overlay`), часть — погрешность проверки (блоки внутри заметок). Доля каждой причины не посчитана.

**13. llms.txt и llms-full.txt B24 UI.** Заметка «Документация не включает материалы Bitrix24 UI v2» при версии пакета 2.21.0 (`/home/user/bx-shef/b24-ui/docs/nuxt.config.ts:752`); «MCP documentation» ведёт на `/raw/docs/getting-started.md`, а не на страницу MCP; «больше 130» и «150+» компонентов в одном файле; в llms-full нет адреса источника у разделов, четыре раздела называются `# Установка`.

**14. B24 Icons.** llms.txt есть (200, `text/plain`), все 9 ссылок на свои сайты отвечают (кроме `/mcp/` на GET — 405, это адрес MCP). В llms.txt, `data/search.json` и llms-full.txt — 1687 иконок, в `data/icons.json` — 1697 и 58 псевдонимов: 10 иконок `specialized-*` (`specialized-car-rent`, `specialized-none`, …) нет в индексе поиска. Версия везде 0.7.0.

**15. Мелочи.** `canonical_url` в шапке Markdown UI без завершающего слэша, sitemap — со слэшем. H1 заглушки `/raw/templates.md` («Шаблоны Bitrix24 UI») не совпадает с HTML.

## Имена пакетов и версии

- `@bitrix24/…` в Markdown: 52 упоминания. В командах установки и импортах — только на страницах перехода (`/raw/docs/getting-started/package.md`, SDK `…/migration/from-bitrix24.md`) как псевдоним `@bitrix24/b24ui-nuxt@npm:@bxshefby/b24ui-nuxt@^2.16.0` и в диффах «было»; устаревших установок вне этих страниц не найдено.
- Версии в тексте: `@bxshefby/b24ui-nuxt@^2.16.0` (5), `^2.20.0` (1); `@bxshefby/b24jssdk@^3.3.0` (6), `^3.1.0` (1), `@3` (6). В npm и в клонах: b24ui-nuxt 2.21.0, b24jssdk 3.4.1, icons-json 0.7.0 — диапазоны `^` их покрывают.
- Ссылки на `bitrix24.github.io/b24icons` (64), `github.com/bitrix24/b24jssdk` (28), `github.com/bitrix24/templates-*`, `starter-b24ui*` остаются в тексте; куда они ведут — не проверяли.

## Не проверено

- Внешние ссылки (602 вхождения), GitHub и содержимое шаблонов `github.com/bitrix24/*` — по условию.
- Блок «Тема» в HTML рисуется в браузере, в ответе сервера его нет: есть ли в HTML вариант для `vite.config.ts`, не видно. В Markdown тема только в виде `app.config.ts`.
- Код из Markdown не собирали и не запускали; вывод «в Vue не соберётся» сделан по исходнику плагина.
- Расхождение числа таблиц на 9 страницах UI (Calendar 33 против 0, Table, PricingTable, User…) — в HTML считаются таблицы живых примеров; вручную не разобрано.
- Сравнение картинок HTML ↔ Markdown не делали (в HTML их дают живые примеры).
- Фильтры MCP `sections` и `headings`, промпты и ресурсы MCP; 13 инструментов UI вызваны выборочно (7 из 13), у SDK — 2 из 5.
- Точное совпадение текста страниц в llms-full и raw — только по выборке 25 страниц (`channels.csv`), не по всем.

## Файлы

`routes.csv`, `parity.json`, `parity.md`, `channels.csv`, `agent-usability.md`, `REPORT.md`; вспомогательные: `links.csv`, `links_summary.json`, `icons_check.json`, `mcp_index.json`, `mcp_dump/`, `md_links.json`, `routes.json`; скрипты: `run_all.sh`, `lib.mjs`, `01_collect.mjs`, `02_parity.py`, `03_links.mjs`, `04_mcp_dump.mjs`, `05_channels.py`, `06_icons.mjs`, `06b_icons_diff.mjs`, `show.mjs`.
