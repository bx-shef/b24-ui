# Доказательства независимой приёмки аудита BX-SHEF — 08.12.2026

Архив к родительскому issue «Независимая приёмка аудита BX-SHEF» (bx-shef/b24-ui#304).
Проверено на опубликованных сайтах 08.12.2026: b24-ui `c14fb38` (2.21.0), b24-js-sdk `1a00f1e` (3.4.1),
b24-icons `eb214d0` (0.7.0), 11 демо шаблонов сборки №35 (B24 UI 2.20.0).

Это разовый срез, а не тесты проекта: скрипты в CI не запускаются и линтером не проверяются.

## Что где лежит

| Папка | Что внутри | К каким issues |
|---|---|---|
| `mcp/` | `run.mjs` — около 150 вызовов MCP UI и SDK (каждый инструмент, ресурс, промпт; верные, неверные и пустые аргументы); `matrix.json` и `matrix.txt` — результат; `*_list.json` — `tools/list`, `resources/list`, `prompts/list` | #300, bx-shef/b24-js-sdk#236 |
| `libsites/` | три сайта библиотек: `matrix.json` (41 страница × 3 экрана × 2 темы), `axe.json`, `contrast.json`, `seo.json`, `link_status.tsv`, `llms_*.tsv`, `cta.json`, ответы чата, оверлеи (`overlay_modal_slideover_drawer.json`, `ov2.txt`), песочница (`docs_play_buttons.csv`, `play_matrix.csv`, `play_results.json`) | #293, #294, #295, #296, #299, #302, #303, #286, bx-shef/b24-js-sdk#235, bx-shef/b24-icons#110 |
| `libsites/shots/` | снимки дефектов `D1…D12` и замеры контраста шапки | те же |
| `templates/` | 11 демо: `routes.json`, `matrix.json` (63 маршрута × 1440/390/320 × 2 темы), `explore.json` (907 нажатий), `axe.json`, `seo.json`, точечные сценарии `claims1…5.json`, сводка `final.json` | #297, bx-shef/b24-ui-template-dashboard#9–#12, bx-shef/b24-ui-template-dashboard-vue#9–#12, bx-shef/b24-ui-template-calendar#9 |
| `templates/shots/` | снимки точечных сценариев и сводные листы | те же |
| `skills/` | живые `llms.txt` трёх сайтов на день проверки, `chk.py` | #301, #302, bx-shef/skills#24 |
| `e2e/` | одно и то же приложение, собранное агентом без MCP и навыков и с ними: журнал `LOG.md`, слой данных `deals.ts`, 8 снимков | #298, #301 |

## Как повторить

- MCP: `node mcp/run.mjs` из папки `mcp/` (нужен `curl`); результат — `matrix.json` и `out/`.
- Сайты и демо: скрипты `libsites/*.js` и `templates/*.js` на Playwright (Chromium, DPR 1); общие функции — `lib.js`. Для axe нужен пакет `axe-core`.
- Порядок запуска, входные и выходные файлы каждого шага — в [RUNBOOK.md](RUNBOOK.md); там же — какие скрипты основные, а какие точечные повторные замеры.

## Чего здесь нет

- Полных матриц снимков (около 1700 файлов, 150 МБ) — оставлены только дефекты и точечные сценарии; снимки пережаты в JPEG, ширина до 1600 px.
- Собранных приложений сквозной проверки, `node_modules`, скачанных страниц сайтов и `llms-full.txt`.
- Проверок на живом портале Битрикс24, в Safari и на реальных телефонах — они не проводились.

## Оговорки к данным

- Замеры сделаны в headless Chromium через прокси. Падение страницы `dashboard-sidebar` (#293) в обычном браузере нужно перепроверить.
- В `libsites/overlay_modal_slideover_drawer.json` поле `btnFail` — артефакт тайминга, `escFail` недостоверен для Drawer; достоверные данные по оверлеям — в `ov2.txt`.
- Уровни «критично / серьёзно / мелко» в `templates/final.json` — оценка проверяющего, а не измерение.
