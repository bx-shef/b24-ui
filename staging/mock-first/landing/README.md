# Форма дерева · Кухня по вашим размерам

Демонстрация столярной студии в Минске: проект угловой кухни «Линия», хронология работ и запись на замер.

[Открыть демо](https://landing.templates.bx-shef.by/) · [Возможность Битрикс24: Сайты и магазины](https://www.bitrix24.ru/features/crm/sites/)

## Что попробовать

Перейдите к этапам заказа, затем заполните форму замера тестовым email. Подтверждение появляется в браузере. Запрос не передаётся в CRM.

В шапке выберите «Проект», «Этапы» или «Запросить замер». Последняя ссылка ведёт к форме локальной заявки.

## Акционная посадочная

На маршруте `/offers` покупатель выбирает первый или повторный заказ, сравнивает три пакета работ, подбирает пакет по составу монтажа и оформляет локальную демо-заявку. Цены и скидки относятся к вымышленной студии. [Ссылка на условия](https://landing.templates.bx-shef.by/offers?segment=existing#conditions) открывает условия для повторного клиента.

[Полная страница на компьютере](screenshots/offers-desktop.png) · [На телефоне](screenshots/offers-mobile.png)

Композиция адаптирована из [акционной посадочной Битрикс24](https://offers.bitrix24.ru/offers/).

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

## Сборка и статистика

Меню «О шаблоне» ведёт в каталог и к запуску GitHub Actions, собравшему образ. В самостоятельной копии значения берутся из `template-build.json`. В каталоге staging CI формирует этот файл перед сборкой.

Публичные идентификаторы счётчиков задаются переменными GitHub Actions `TEMPLATES_GA4_ID` и `TEMPLATES_METRIKA_ID`. В локальной копии им соответствуют поля `ga4` и `metrika` в `template-build.json`. Пустые значения отключают интеграции. Посетитель может включить сбор событий и отозвать согласие в меню «О шаблоне». Счётчики получают тип маршрута, название действия, идентификатор шаблона и SHA сборки. Поля форм, текст документов, параметры URL и идентификаторы диалогов исключены.

[Как вести проект и принимать изменения](CONTRIBUTING.md)
