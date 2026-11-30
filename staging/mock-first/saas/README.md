# Маршрут · Диспетчерская выездного сервиса

Рабочее пространство сервисной компании: сравните варианты для одной бригады и сети участков.

[Открыть демо](https://saas.templates.bx-shef.by/) · [Возможность Битрикс24: Потоки задач](https://www.bitrix24.ru/features/tasks/flow/)

## Что попробовать

Сравните варианты рабочего пространства и откройте регистрацию из выбранной карточки. Вводите только тестовые данные. Демо проверяет поля в браузере, аккаунт и подписка не создаются.

Откройте [сравнение тарифов](https://saas.templates.bx-shef.by/pricing). При переходе к регистрации из карточки в форме появится выбранный тариф.

На странице тарифов переключайте расчёт за месяц и за год. Суммы иллюстрируют сценарий. В блоге можно открыть разбор выезда, перейти в связанный регламент и вернуться к списку инструкций.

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

![Диспетчерская выездного сервиса](screenshots/desktop.png)

[Мобильный экран](screenshots/mobile.png) · [Описание для поисковых ассистентов](https://saas.templates.bx-shef.by/llms.txt)

## Источники и другие примеры

[Исходный шаблон](https://github.com/nuxt-ui-templates/saas/tree/68a523f70c56452a7aa72debdf930fc84ae82ab1)

[Классная комната](https://starter.templates.bx-shef.by/) · [Дело и слово](https://starter-vue.templates.bx-shef.by/) · [Лавка заказов](https://dashboard.templates.bx-shef.by/) · [Контур мебели](https://dashboard-vue.templates.bx-shef.by/) · [Смена](https://docs.templates.bx-shef.by/) · [Форма дерева](https://landing.templates.bx-shef.by/) · [Стол сервиса](https://chat.templates.bx-shef.by/) · [Методическая](https://chat-vue.templates.bx-shef.by/) · [Бригада](https://calendar.templates.bx-shef.by/) · [Практика](https://editor.templates.bx-shef.by/)

[UI](https://b24-ui.bx-shef.by/) · [JS SDK](https://b24-js-sdk.bx-shef.by/) · [Icons](https://b24-icons.bx-shef.by/)
