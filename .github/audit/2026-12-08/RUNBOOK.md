# Порядок запуска проверок

Порядок, в котором скрипты архива дают те же файлы результата. Запускать из папки скрипта.
Нужны Node 22+, Playwright с Chromium, `curl`; для axe — `npm i axe-core` в папке скрипта.
Все скрипты только читают опубликованные сайты: GET-запросы, нажатия в демо, вызовы чтения MCP.

Скрипты двух видов:

- **основной** — пишет файл результата, на который ссылаются issues;
- **точечный** — повторный замер одного дефекта, печатает в консоль и делает снимок.

## 1. MCP (`mcp/`)

| Шаг | Команда | Результат |
|---|---|---|
| 1 | `node run.mjs` | `matrix.json`, `matrix.txt`, `*_list.json`, сырые ответы в `out/` |

`rpc.sh` — обёртка одного вызова JSON-RPC, её зовёт `run.mjs`.

## 2. Сайты библиотек (`libsites/`)

| Шаг | Команда | Читает | Результат |
|---|---|---|---|
| 1 | `node nav.js` | сайты | `nav_links.json` — ссылки навигации трёх сайтов |
| 2 | `node routes.js` | `nav_links.json`, sitemap | `routes_summary.json`, `tocheck.tsv`; статусы адресов из `tocheck.tsv` собраны `curl` в `link_status.tsv`, ссылки `llms.txt` — в `llms_status.tsv` и `llms_check.tsv` |
| 3 | `node matrix.js` | список страниц в скрипте | `matrix.json` — 41 страница × 1440/390/320 × 2 темы |
| 4 | `node axe.js` | `axe-core` | `axe.json` |
| 5 | `node contrast.js` | — | `contrast.json` |
| 6 | `node seo.js` | — | `seo.json` |
| 7 | `node cta.js` | — | `cta.json` |
| 8 | `node misc.js > misc.txt` | `nav_links.json` | `misc.txt` |
| 9 | `node overlay.js modal,slideover,drawer` | — | `overlay_modal_slideover_drawer.json` |
| 10 | `node ov2.js > ov2.txt` | — | достоверные данные по фокусу и Esc |
| 11 | `node playcollect.js` | `b24-ui.sitemap.txt` | `play_buttons.json`, `docs_play_buttons.csv` |
| 12 | `node playtest.js` | `play_buttons.json` | `play_matrix.csv`, `play_results.json` |

Точечные: `axe2.js`, `chat.js`, `chat2.js`, `chatm.js`, `chatm2.js` (чат «Спросить AI»), `codeshot.js`,
`darkcard.js`, `playdark.js` (тёмная тема), `dsb.js`, `dsb2.js` (страница `dashboard-sidebar`), `icons.js`,
`icons2.js`, `playcollect2.js`, `playprobe.js`, `probe.js` … `probe4.js`, `sdk320.js`, `sdk320b.js`.

## 3. Демо шаблонов (`templates/`)

| Шаг | Команда | Читает | Результат |
|---|---|---|---|
| 1 | `node crawl.js` | 11 демо | `routes.json` — реестр маршрутов |
| 2 | `node matrix.js` | список маршрутов в скрипте | `matrix.json` — 63 маршрута × 1440/390/320 × 2 темы; дозапускается с места остановки |
| 3 | `node explore.js` | — | `explore.json` — нажатия по интерактивным элементам; дозапускается |
| 4 | `node axe.js` | `axe-core` | `axe.json` |
| 5 | `node seo.js` | — | `seo.json` |
| 6 | `node claims1.js` … `node claims5.js` | — | `claims1.json` … `claims5.json` — заявленные дефекты шести PR от 04.12 |
| 7 | `node final.js` | — | `final.json` — сводка |

Точечные и служебные: `nav.js` … `nav5.js` (активный пункт меню Dashboard), `agg.js`, `exsum.js`, `sum.js`
(печать сводок), `crop.js`, `sheet.py` (сборка листов снимков).

## 4. Навыки и llms (`skills/`)

| Шаг | Команда | Результат |
|---|---|---|
| 1 | `python3 chk.py` | сверка утверждений навыков с исходниками, печать в консоль; путь к клону b24-ui задан в первой строке скрипта |

## Что перепроверять первым при повторной приёмке

1. `templates/crawl.js` и сверка `/template-build.json` каждого демо с `docs/content/templates.yml`.
2. `templates/claims*.js` — после слияния PR шаблонов и выкатки новых ревизий дефекты не воспроизводятся.
3. `libsites/contrast.js` — после перехода сайтов Icons и SDK на B24 UI 2.21.1.
4. `mcp/run.mjs` — сравнить `matrix.txt` с сохранённым.
