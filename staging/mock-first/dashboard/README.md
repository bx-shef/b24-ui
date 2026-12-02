# Лавка заказов · Заказы интернет-магазина

Рабочее место менеджера: отберите заказы по периоду, сравните суммы и найдите заказы на этапе сборки.

[Открыть демо](https://dashboard.templates.bx-shef.by/) · [Возможность Битрикс24: Интернет-магазин](https://www.bitrix24.ru/features/crm/shop/)

## Что попробовать

Во «Входящих» выберите письмо о комплектации и нажмите «Открыть заказ». Таблица покажет связанный заказ.

Выберите период и введите «посылка». Изменятся таблица, сумма в BYN и распределение заказов по стадиям. Очистите фильтр для возврата всех заказов.

Отфильтруйте заказы, откройте раздел «Клиенты» и вернитесь к сделкам. Значение фильтра сохраняется. На телефоне разделы доступны через «Меню разделов».

Разделы доступны по прямым адресам `/inbox`, `/customers` и `/settings`. Прочитайте обращение, добавьте тестового клиента или измените уведомления. Изменения хранятся в памяти текущей вкладки.

Четыре показателя и график стоимости заказов пересчитываются при смене периода и поиске по названию. Под таблицей можно раскрыть распределение по стадиям.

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

![Заказы интернет-магазина](screenshots/desktop.png)

[Мобильный экран](screenshots/mobile.png) · [Описание для поисковых ассистентов](https://dashboard.templates.bx-shef.by/llms.txt)

## Источники и другие примеры

[Исходный шаблон](https://github.com/nuxt-ui-templates/dashboard/tree/650397f9942e4fe37e9939a0991330d2f20c6e9f) · [Исходный шаблон](https://github.com/bitrix24/templates-dashboard/tree/d28230dd16bfcefaa3796aa4baf56d606db7d896)

[Классная комната](https://starter.templates.bx-shef.by/) · [Дело и слово](https://starter-vue.templates.bx-shef.by/) · [Контур мебели](https://dashboard-vue.templates.bx-shef.by/) · [Смена](https://docs.templates.bx-shef.by/) · [Форма дерева](https://landing.templates.bx-shef.by/) · [Маршрут](https://saas.templates.bx-shef.by/) · [Стол сервиса](https://chat.templates.bx-shef.by/) · [Методическая](https://chat-vue.templates.bx-shef.by/) · [Бригада](https://calendar.templates.bx-shef.by/) · [Практика](https://editor.templates.bx-shef.by/)

[UI](https://b24-ui.bx-shef.by/) · [JS SDK](https://b24-js-sdk.bx-shef.by/) · [Icons](https://b24-icons.bx-shef.by/)

## Сборка и статистика

Меню «О шаблоне» ведёт в каталог и к запуску GitHub Actions, собравшему образ. В самостоятельной копии значения берутся из `template-build.json`. В каталоге staging CI формирует этот файл перед сборкой.

Публичные идентификаторы счётчиков задаются переменными GitHub Actions `TEMPLATES_GA4_ID` и `TEMPLATES_METRIKA_ID`. В локальной копии им соответствуют поля `ga4` и `metrika` в `template-build.json`. Пустые значения отключают интеграции. Посетитель может включить сбор событий и отозвать согласие в меню «О шаблоне». Счётчики получают тип маршрута и название действия. Поля форм, текст документов, параметры URL и идентификаторы диалогов исключены.
