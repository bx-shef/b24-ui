# Смена · Справочник управляющего кофейней

Регламенты открытия смены, приёмки поставки и передачи кассы для команды кофейни.

[Открыть демо](https://docs.templates.bx-shef.by/) · [Возможность Битрикс24: База знаний](https://www.bitrix24.ru/features/company/knowledge-base/)

## Что попробовать

На главной отметьте готовность кассы, кофемашины и команды в чек-листе «Перед первой чашкой». Затем откройте регламент открытия смены. Поиск ищет по заголовку и описанию. Исходники доступны по /api/raw/start, /api/raw/content и /api/raw/handover. MCP на /mcp предоставляет list-pages и get-page.

В статье откройте поиск или выберите заголовок в оглавлении. На телефоне список статей раскрывается кнопкой «Разделы справочника». Ссылка на исходный Markdown расположена в заголовке статьи. Внизу доступны соседние регламенты.

## Запуск

Node.js 24, Nuxt с серверным рендерингом, компоненты Bitrix24 UI. Для демо не нужны токены, портал или персональные данные.

```sh
npm ci
npm run dev
```

Проверка перед публикацией:

```sh
npm run lint
npm run typecheck
npm run build
npm run preview
```

Production-сервер запускается командой `node .output/server/index.mjs`.

## Предпросмотр

![Справочник управляющего кофейней](screenshots/desktop.png)

[Мобильный экран](screenshots/mobile.png) · [Описание для поисковых ассистентов](https://docs.templates.bx-shef.by/llms.txt)

## Источники и другие примеры

[Исходный шаблон](https://github.com/nuxt-ui-templates/docs/tree/e77cb1f6b84dea880ea0d1d54b3b456f8e0920dc)

[Классная комната](https://starter.templates.bx-shef.by/) · [Дело и слово](https://starter-vue.templates.bx-shef.by/) · [Лавка заказов](https://dashboard.templates.bx-shef.by/) · [Контур мебели](https://dashboard-vue.templates.bx-shef.by/) · [Форма дерева](https://landing.templates.bx-shef.by/) · [Маршрут](https://saas.templates.bx-shef.by/) · [Стол сервиса](https://chat.templates.bx-shef.by/) · [Методическая](https://chat-vue.templates.bx-shef.by/) · [Бригада](https://calendar.templates.bx-shef.by/) · [Практика](https://editor.templates.bx-shef.by/)

[UI](https://b24-ui.bx-shef.by/) · [JS SDK](https://b24-js-sdk.bx-shef.by/) · [Icons](https://b24-icons.bx-shef.by/)

## Сборка и статистика

Меню «О шаблоне» ведёт в каталог и к запуску GitHub Actions, собравшему образ. В самостоятельной копии значения берутся из `template-build.json`. В каталоге staging CI формирует этот файл перед сборкой.

Публичные идентификаторы счётчиков задаются переменными GitHub Actions `TEMPLATES_GA4_ID` и `TEMPLATES_METRIKA_ID`. В локальной копии им соответствуют поля `ga4` и `metrika` в `template-build.json`. Пустые значения отключают интеграции. Посетитель может включить сбор событий и отозвать согласие в меню «О шаблоне». Счётчики получают тип маршрута и название действия. Поля форм, текст документов, параметры URL и идентификаторы диалогов исключены.
