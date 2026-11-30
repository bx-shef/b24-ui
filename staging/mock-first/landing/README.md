# Форма дерева · Кухня по вашим размерам

Как проходит заказ кухни: от заявки на замер и согласования проекта до монтажа и приёмки.

[Открыть демо](https://landing.templates.bx-shef.by/) · [Возможность Битрикс24: Сайты и магазины](https://www.bitrix24.ru/features/crm/sites/)

## Что попробовать

Перейдите к этапам заказа, затем заполните форму замера тестовым email. Подтверждение появляется в браузере. Запрос не передаётся в CRM.

В шапке выберите «Проект», «Этапы» или «Запросить замер». Последняя ссылка ведёт к форме локальной заявки.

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

![Кухня по вашим размерам](screenshots/desktop.png)

[Мобильный экран](screenshots/mobile.png) · [Описание для поисковых ассистентов](https://landing.templates.bx-shef.by/llms.txt)

## Источники и другие примеры

[Исходный шаблон](https://github.com/nuxt-ui-templates/landing/tree/b2c343cb40085b8eb89aca149397f45ab03561d0)

[Классная комната](https://starter.templates.bx-shef.by/) · [Дело и слово](https://starter-vue.templates.bx-shef.by/) · [Лавка заказов](https://dashboard.templates.bx-shef.by/) · [Контур мебели](https://dashboard-vue.templates.bx-shef.by/) · [Смена](https://docs.templates.bx-shef.by/) · [Маршрут](https://saas.templates.bx-shef.by/) · [Стол сервиса](https://chat.templates.bx-shef.by/) · [Методическая](https://chat-vue.templates.bx-shef.by/) · [Бригада](https://calendar.templates.bx-shef.by/) · [Практика](https://editor.templates.bx-shef.by/)

[UI](https://b24-ui.bx-shef.by/) · [JS SDK](https://b24-js-sdk.bx-shef.by/) · [Icons](https://b24-icons.bx-shef.by/)
