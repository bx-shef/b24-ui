# Дело и слово · От запроса до первой консультации

Приёмная юридического бюро: зарегистрируйте обращение, соберите документы и согласуйте время консультации.

[Открыть демо](https://starter-vue.templates.bx-shef.by/) · [Возможность Битрикс24: CRM](https://www.bitrix24.ru/features/crm/)

## Что попробовать

Откройте памятку приёма. Проверьте сведения об обращении, комплект документов и сроки. После трёх отметок подтвердите готовность карточки к передаче юристу. Сценарий также доступен по прямой ссылке `/mock-first`.

## Запуск

Node.js 24, Vue и Vite, компоненты Bitrix24 UI. Для демо не нужны токены, портал или персональные данные.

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

Для прямых ссылок на клиентские маршруты настройте возврат index.html.

## Предпросмотр

[Вся страница на компьютере](screenshots/desktop-full.png) · [Вся страница на телефоне](screenshots/mobile-full.png)

![От запроса до первой консультации](screenshots/desktop.png)

[Мобильный экран](screenshots/mobile.png) · [Описание для поисковых ассистентов](https://starter-vue.templates.bx-shef.by/llms.txt)

## Источники и другие примеры

[Исходный шаблон](https://github.com/nuxt-ui-templates/starter-vue/tree/8f4678d7fccdb78cf2282f4e6f85201eb76bc643) · [Исходный шаблон](https://github.com/bitrix24/starter-b24ui-vue/tree/817746bd9dc548f0fa27887fdf27d44430f05f2a)

[Классная комната](https://starter.templates.bx-shef.by/) · [Лавка заказов](https://dashboard.templates.bx-shef.by/) · [Контур мебели](https://dashboard-vue.templates.bx-shef.by/) · [Смена](https://docs.templates.bx-shef.by/) · [Форма дерева](https://landing.templates.bx-shef.by/) · [Маршрут](https://saas.templates.bx-shef.by/) · [Стол сервиса](https://chat.templates.bx-shef.by/) · [Методическая](https://chat-vue.templates.bx-shef.by/) · [Бригада](https://calendar.templates.bx-shef.by/) · [Практика](https://editor.templates.bx-shef.by/)

[UI](https://b24-ui.bx-shef.by/) · [JS SDK](https://b24-js-sdk.bx-shef.by/) · [Icons](https://b24-icons.bx-shef.by/)

## Сборка и статистика

Меню «О шаблоне» ведёт в каталог и к запуску GitHub Actions, собравшему образ. В самостоятельной копии значения берутся из `template-build.json`. В каталоге staging CI формирует этот файл перед сборкой.

Публичные идентификаторы счётчиков задаются переменными GitHub Actions `TEMPLATES_GA4_ID` и `TEMPLATES_METRIKA_ID`. В локальной копии им соответствуют поля `ga4` и `metrika` в `template-build.json`. Пустые значения отключают интеграции. Посетитель может включить сбор событий и отозвать согласие в меню «О шаблоне». Счётчики получают тип маршрута и название действия. Поля форм, текст документов, параметры URL и идентификаторы диалогов исключены.
