# Карта проекта bx-shef/b24-ui

Последняя сверка — 2026-12-15.

B24 UI — библиотека интерфейсов для приложений Битрикс24 на Nuxt и Vue. Пакет npm — `@bxshefby/b24ui-nuxt`. Сайт объединяет документацию, MCP, навыки, песочницу и каталог 11 шаблонов. [Сайт](https://b24-ui.bx-shef.by/) · [Семейство BX-SHEF](https://github.com/bx-shef/ecosystem)

## Документация разработки

[План разработки и приёмки помощника Play](play-roadmap.md) связывает пять рабочих документов. Они лежат вне коллекций сайта. В исторических отчётах Play и Air остаются результаты на дату каждого прогона.

| Документ | Назначение | Когда обновлять |
|---|---|---|
| [Air Design System](air-design-system.md) | Общие правила оформления | Меняются токены, иерархия или адаптивность |
| [Component Registry](component-registry.md) | Компоненты, свойства, события, слоты | Изменился API или источник метаданных |
| [UX Patterns](ux-patterns.md) | Правила совместного использования компонентов | Добавился сценарий или обнаружена ошибка взаимодействия |
| [Play AI](play-ai.md) | Агентский цикл, генерация и редактирование | Изменились справка, инструменты, проверка или применение |
| [Quality Matrix](quality-matrix.md) | Покрытие проверками каждого компонента | Добавлен компонент, пример или регрессия |

## Быстрая проверка

```sh
pnpm install --frozen-lockfile
pnpm run dev:prepare
pnpm run docs
```

Откройте адрес из вывода Nuxt. Перейдите в «Шаблоны», выберите Starter и нажмите «Начать с шаблона». В варианте «VS Code и Git» команды и промпт должны содержать репозиторий и ревизию Starter из манифеста. Для проверки Vue выберите этот фреймворк и повторите шаги с Chat Vue. [Манифест шаблонов](content/templates.yml)

В `package.json` закреплены требования к Node.js и pnpm. Собирайте пакет командой `pnpm run build`. Перед PR выполните `pnpm run lint`, `pnpm run typecheck`, `pnpm run test:workflows` и `pnpm run test`. Для изменений модуля добавьте `pnpm run test:module`. [Руководство разработчика](../CONTRIBUTING.md)

## Из чего состоит

| Часть | Вход |
| --- | --- |
| Библиотека | `src/module.ts`, `src/runtime/components`, `src/theme`, `src/runtime/air-design-tokens` |
| Сайт и Markdown | `docs/`, `docs/app/`, `docs/server/`. Публичные форматы — HTML, `/raw/…md` и `llms.txt` |
| MCP и навыки | `docs/server/mcp/`, `skills/`, `/.well-known/skills/`. Сайт, каталог и MCP берут данные шаблонов из одного манифеста |
| Песочница | `playgrounds/repl/`, на сайте — `/play/`. [Помощник по описанию и скриншоту](../deploy/docs/README.md#помощник-в-песочнице-play), [редактирование компонентов каталога](../deploy/docs/README.md#изменение-примера-в-play), копирование кода и заказ разработки. Для разработки также есть `playgrounds/nuxt/` и `playgrounds/vue/` |
| Шаблоны | `docs/content/templates.yml`, `deploy/templates/`. В манифесте закреплены репозиторий, ревизия и версия UI каждого демо |
| Разработка | `test/`, `scripts/`, `cli/`, `tools/review-tier.sh` |

## Окружение и выкладка

- Локальная документация запускается без ключей. Переменные сайта перечислены в файлах окружения. Ключ и модель чата сайта задаёт администратор в окружении контейнера. [Локальное окружение](.env.example) · [Серверное окружение](../deploy/docs/.env.example)
- Сайт собирается из `main` workflow Docs image. Сервер обновляет образ из GHCR через Watchtower. Ревизия видна в запуске Actions. Применение образа проверяется на публичном маршруте, затронутом изменением. [Сборки сайта](https://github.com/bx-shef/b24-ui/actions/workflows/docs-image.yml) · [Развёртывание сайта](../deploy/docs/README.md)
- Демо собираются по закреплённым ревизиям. Сверяйте `sourceSha` в `/template-build.json` каждого стенда с `revision` в манифесте. У Landing есть второй маршрут `/offers`. [Развёртывание демо](../deploy/templates/README.md)
- Порядок веток, ревью и CI описан в правилах репозитория. PR выпуска требует решения владельца. [Правила AGENTS.md](../AGENTS.md) · [Выпуск пакета](../.github/contributing/releasing.md)

## Текущее состояние

| Часть | Проверено |
| --- | --- |
| npm | Опубликована 3.0.0 с удалением старых зависимостей иконок. Чистые Nuxt и Vue/Vite проекты собраны и проверены с пакетом из npm. [Релиз 3.0.0](https://github.com/bx-shef/b24-ui/releases/tag/v3.0.0) · [Отчёт Dinner для 2.23.0](https://github.com/bx-shef/ecosystem/pull/23) |
| Документация и Playground | Проверены HTML и Markdown, импорты Vue, HTTP 404 и примеры песочницы. В шапке песочницы Василёк и ссылка на репозиторий BX-SHEF. [Markdown](https://github.com/bx-shef/b24-ui/pull/388) · [Playground](https://github.com/bx-shef/b24-ui/pull/396) |
| Каталог | У всех 11 шаблонов есть «Проверка демо». Для Chat, Chat Vue и Editor каталог показывает состояние настройки ИИ. Starter и Chat Vue прошли клавиатурный сценарий и проверку копирования при недоступном буфере. [Демо](https://github.com/bx-shef/b24-ui/pull/419) · [Сценарий запуска](https://github.com/bx-shef/b24-ui/issues/254#issuecomment-7730436568) |
| Демо шаблонов | 19.12.2026 владелец подтвердил прогон всех 11 шаблонов после миграции иконок. Сверены lockfile: B24 UI 3.0.0 и Icons JSON 0.7.1, старых пакетов и импортов нет. Все 11 демо отвечают HTTP 200, опубликованные `sourceSha` совпадают с манифестом и ветками `main` шаблонов. [Ревизии](content/templates.yml) · [Миграция #281](https://github.com/bx-shef/b24-ui/issues/281) · [Предыдущая приёмка 404](https://github.com/bx-shef/b24-ui/issues/355) |
| Starter Nuxt и Vue | 21.12.2026: в самостоятельных шаблонах реализована единая `project.config.json`, настраиваемые оболочка, SEO, реквизиты и аналитика по согласию, отдельная PWA-сборка, нейтральные примеры деплоя и инструкции для агентов. Проверены обе темы, 320/390/768/1440 px, пользовательская конфигурация и смена офлайн-кеша. Добавлены первая вкладка AI с копируемым промптом, автономные инструкции для Codex/Claude и выбор способа размещения (Битрикс24 Вайбкод, собственный сервер или регламент проекта). Публикация следует закреплённым ревизиям в манифесте. [AI Starter Nuxt PR #20](https://github.com/bx-shef/b24-ui-template-starter/pull/20) · [AI Starter Vue PR #21](https://github.com/bx-shef/b24-ui-template-starter-vue/pull/21) · [Starter Nuxt PR #19](https://github.com/bx-shef/b24-ui-template-starter/pull/19) · [Starter Vue PR #20](https://github.com/bx-shef/b24-ui-template-starter-vue/pull/20) |
| Доступность | Проверены обе темы, контраст элементов календаря, элементы навигации и сенсорные цели из аудита. Для оверлеев остаётся приёмка на физическом iPhone. [Доступность](https://github.com/bx-shef/b24-ui/issues/299) · [Оверлеи](https://github.com/bx-shef/b24-ui/issues/316) |

## Открытые задачи

1. **P0, адаптивные оверлеи.** После выкладки проверить порядок кнопок на границе 768 CSS px. На физическом iPhone проверить экранную клавиатуру, нижний отступ и сохранение данных. [Оверлеи #316](https://github.com/bx-shef/b24-ui/issues/316)
2. **P1, пакет и демо.** Довести совместимые CSS-утилиты и исправления Editor до потребителей. Автоматический прогон на публичной выкладке прошёл для 11 демо. Для каталога остаётся приёмка статусов ИИ после выкладки. [Утилиты #311](https://github.com/bx-shef/b24-ui/issues/311) · [Editor #315](https://github.com/bx-shef/b24-ui/issues/315) · [Каталог #310](https://github.com/bx-shef/b24-ui/issues/310) · [Приёмка шаблонов #226](https://github.com/bx-shef/b24-ui/issues/226)
3. **Независимая приёмка.** Подтвердить выложенную типографику и готовность примеров. Для запуска шаблонов осталось проверить путь внутри Вайбкода и Claude Code. [Аудит #304](https://github.com/bx-shef/b24-ui/issues/304) · [Типографика #314](https://github.com/bx-shef/b24-ui/issues/314) · [Запуск шаблонов #254](https://github.com/bx-shef/b24-ui/issues/254)
4. **Сопровождение.** Автоматизировать открытие PR выпуска через GitHub App и проверить карты соседей и шаблонов. [Выпуск #258](https://github.com/bx-shef/b24-ui/issues/258) · [Карты #321](https://github.com/bx-shef/b24-ui/issues/321)

## Решения владельца

- Выпуск 2.23.1 опубликован отдельно перед 3.0.0. [PR выпуска](https://github.com/bx-shef/b24-ui/pull/402)
- В 3.0.0 удалены старые зависимости иконок. Приложения на Nuxt и Vue с прямыми импортами старых иконок подключают нужный пакет сами или переходят на `B24Icon` и коллекцию `bx24`. [PR перехода](https://github.com/bx-shef/b24-ui/pull/414)
- Для десяти репозиториев шаблонов нужны права администратора, чтобы настроить Website, Topics и Template repository. [Каталог и настройки GitHub](https://github.com/bx-shef/b24-ui/issues/202)

## Связи

- Синхронизация с Nuxt UI — ручной перенос из `nuxt/ui:v4` в B24 UI. Начинаем с первого коммита после `cursor`, проверяем изменения по порядку, записываем решение по каждому коммиту и сливаем PR после ревью и зелёного CI. [Правила переноса](../.sync/PORTING.md) · [Реестр и курсор](../.sync/nuxt-ui.json) · [Журнал решений](../.sync/log/)
- Родительский `bitrix24/b24ui` — отдельный источник переносов. [Bitrix24 UI](https://github.com/bitrix24/b24ui)
- SDK подключает REST API Битрикс24, Icons поставляет коллекцию `@bxshefby/icons-json`. Задачи между репозиториями ведутся через GitHub issues по правилам семейства. [SDK](https://github.com/bx-shef/b24-js-sdk) · [Icons](https://github.com/bx-shef/b24-icons) · [Правила координации](../AGENTS.md#coordination-with-sibling-repositories)
- Шаблоны развиваются в 11 самостоятельных репозиториях. B24 UI закрепляет ревизии для сборки демо и показывает ссылки на исходники. [Репозитории и ревизии](content/templates.yml)

## Air Design System

[Правила оформления](air-design-system.md) · [Единый план Play и архив проверок](play-roadmap.md) · [Поведение помощника](play-ai.md).

Паспорта и примеры находятся в `skills/b24-ui-air`, сборка в `docs/utils/buildAir.ts`, проверки в `test/utils/play-air.spec.ts` и `tools/play-air.mjs`.
