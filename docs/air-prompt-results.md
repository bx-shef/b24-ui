# Что получилось в живом MCP B24 UI

[11 запросов для Codex](air-prompts.md) · [Открыть демо в Play](https://b24-ui.bx-shef.by/play/?view=preview#eNqNVs1u20YQfpUJL5RgUYoFHwpBlNMYCFCgueQa5rAmh/LW5JIll5INRUCsIE2BBjHae1ukT6C6NuI4kQL0CXbfqNhdkqLspuhF1O7sfPP3zc7OrK/TtDsp0BpYw9zPaMohR16kEBE2dj2L55418hiN0yTjMAM/idOCY9CBDEOYQ5glMdiTAm2PecxPWK4Asgn1MQdXHWo99RjADGgwgN0OMBLjAOyDJ49BvBNX4kJcyRd2B/JT5g/A1nt/ibW4FCt5DuICdu8P+vftDhCf0wkOgGcFdgADyslhVK5h3tkY6ddGxO9iLV/LhVg2DPwiXyuTYqnBvxrs/hd4SKIcYe6xZ+0quu8LzE7L0Gy73k6RBZSNjWDIivgQs1GrFvtHhI3rlNyv97NkqjartLZabXBHdQa7ExIV2A1pxDFr5VrUVcF1efJtMsXsgOTYancp86MiwLylnSu1eEbjVnv7ZLtdW+YkGyP/H7ZZUFmmAbiuW4VqDihAj4UF8zlNGAQ09xPG0OetNsxUUWgIrXvGmNHY71b5hefPYUvUNXVoQ4a8yJhS/xcxuKYuSlzm1ch3dtTWlnvgQsECDCnDwGNzjw17huYj5faQY5xGhONIKQ5jQhn4Eclz17PiE4cUPIGYnDhTp38SQZ4SH51TZw9Sp6/bAgBgeLRb63A84fpomDDu5BjTwyQKPGukmCguxY34KN8q/omVuJbnw97RboXysL/3KMniRxSjACJyiJHrWVrtWp6JGxCfxRrESizFe3Ehlhrgbe2EAfiGpQWHiRMngVbXbPAsSCPi41ESBZgp0F/FUnyQC3EN8ky3woWy4Vl1GFMnLKLIs6BXeddrutdw+YBkAUycMFHAJXOAMk1rz4LBMZ5uBF0aNB0O6KS2GEZ4AurHmWYkBcoxzh0fGccMvityTsNT5xD5FJHBmKTOXgPIQDWWqib9DfStUsxmFcV1J8F8Puwd9bfV0+apknT75j65VcW1DepS+U0ubm8r3PQW7DZR8hj0N0BDSZqwkiryTHwUV+YOlOeqTNdiJV/JF2KtCi/ei6X8QTEI/n4PDVfVHXfH8LC3nZ5hnhIGE4eGrmfdq1SrnlQe/CHW4qN8I24U5T4rq/JMfBJruZAvhj2l3oR72N97WHCeKEyMcjTA29nzrA2nm7m6lgv5xrPggR9R/9j1rM012iRNTcTtaDQtFQWrtaJUFZiiYDdCNuZHDWpXPdxvMjHVSQfVV/JHcSU+yZegclzFrpaq316b2aQWV6YXP4hLU+9myhsZqYN+J/4s86hD1u1sOrsZfTVbbHur+RoRp1V85cXnWZAlEarIOOGFmtZ3ybjV52ItLkraVEOpyRjl/OMkIFEVzSBJkamElje1Z9USTrk2bd+tKdiwAy2jsW8abX8fbLsNO2Dv2xuQBvlNnr7EdF2Ihb751jqShTyT5131ilhrhaVYyZ/FSqzkT6o8l/pouah15Uujp4b/wZPH3UY0fsJCmsWuZ8027J6SjFE2Ll8Gm32ix10+gKfNDp/BMZ4OwC6h7I4hgLkhbnv/5st9/dYuXzR3gAnzMdrGXYhPusxLWz1UKo1n1d/5JsQHmxA3c7ohLtKAcKwKXs7PkXpWqRluxn3joVMP1o0Nw9lhT03SkRq2jQFrzf8BJKMsIw==) · [Исходник демо](examples/air-prompts/App.vue.txt)

**Вывод.** Проверка имён API и готовые примеры полезны. Поиск зависит от слов. Подбор подходящих примеров, объединение кода и проверку результата выполнял Codex. Проверка одного агента с подключённым MCP не измеряет эффект установки Skills в других клиентах.

## Попробовать за минуту

Откройте демо, проверьте исходник перед запуском в редакторе. Данные вымышленные. Перезагрузка возвращает исходное состояние.

1. Введите xyz, сбросьте поиск. Для почты доступен только просмотр.
2. Найдите CRM. Нажмите «Отключить» и «Отмена». Повторите с Escape. Фильтр остаётся, подключение активно.
3. Откройте снова и остановите синхронизацию. Статус меняется, число отключённых сервисов равно одному.

![Отключение CRM на экране шириной 390 px](examples/air-prompts/mobile.png)

[Play при 1280 px](examples/air-prompts/split.png) · [Play при 1920 px](examples/air-prompts/desktop.png)

Ширина указана для браузера. На 1280 px редактор занимает половину окна, поэтому узкое превью всё ещё показывает нижний лист. Для оценки адаптивности учитывайте ширину самого iframe.

## Протокол

MCP сообщил версию 3.2.0. Сборка сайта `ec033343-91c2-44a2-af26-b0931e5f6a1a`. В Chromium открывались ссылки публичного Play. Для демо я собрал новый Vue-пример с локальными данными, опираясь на правила directory и confirmation. Проверены ширины браузера 390, 1280 и 1920 px, попыток POST из демо не обнаружено. Реальных подключений, удаления и проверки серверных прав нет.

### Поиск и консультация

Входы b24-ui-search-design-patterns приведены дословно, результаты в порядке выдачи. Последние шесть фраз добавлены для проверки переформулировок. Это небольшой направленный тест.

| Поисковая фраза | Найденные образцы |
|---|---|
| выдать доступ к отчёту сотрудникам и отделам | roles |
| удалить подключение к CRM | confirmation, roles |
| список интеграций со статусами | roles |
| договор в боковой панели | sidepanel |
| закрепить кнопки внизу формы | company, sidepanel |
| сохранить черновик при закрытии | company |
| выбор пользователей | roles |
| подтверждение удаления | confirmation |
| закрепить действия | sidepanel |
| подключение интеграции | roles |
| кто может видеть отчёт | Пусто |
| сотрудники и отделы | Пусто |
| закрыть без сохранения | Пусто |
| не дать потерять введённые данные | Пусто |
| ничего не найдено | Пусто |
| остановить синхронизацию | Пусто |

**Что советовать разработчику.** Для отчёта с тысячами людей я бы выбрал панель с поиском, списком выбранных по id и отдельным сохранением. Для короткого списка хватит выпадающего выбора. Образец roles показывает мастер ролей. Выбора тёзок и наследования доступа от отдела там нет. Нужна договорённость о правах и проверка сервером.

Для отключения CRM достаточно B24Modal с именем объекта и последствиями. Отключение обратимо, поэтому в демо не использовано слово «удалить». Для безвозвратного удаления потребуются другой текст и проверка последствий. Подтверждение привязано только к @confirm.

### Что запускалось в браузере

По b24-ui-get-composition-example получены четыре исходника и четыре ссылки. Каждый сценарий прошёл на 390 и 1280 px.

| Образец | Наблюдаемый результат |
|---|---|
| company | Телефон 271 остался в поле после перестановки. Проверка пустого названия показала ошибку и перевела фокус. |
| roles | После «Далее» и «Назад» осталась введённая инструкция. |
| confirmation | Отмена и Escape закрыли окно без результата удаления. Только подтверждение показало результат. |
| sidepanel | После перестановки, Escape, продолжения и отмены восстановилось исходное состояние переключателя. |

Передал в b24-ui-review-interface номера 5 и 6 для confirmation. Он пометил их passed и оставил остальные восемь untested. Это учёт сообщённых результатов. Браузер запускал агент.

### Исправление существующего кода

Через b24-ui-validate-component-usage проверил три компонента.

- B24Chip — text подтверждён. Контрольное выдуманное свойство fictionalProp попало в unconfirmed.
- B24Modal — подтверждены свойство и событие confirm, слоты illustration и body, модель open.
- B24PromoModal — primaryLabel, secondaryLabel, события primary и secondary не подтверждены. Слоты actions и character и модель open подтверждены.

В исходном примере встречи у окна не было двух ожидаемых действий. Локально заменил неподдерживаемые подписи и событие на две B24Button в #actions с функцией close. На обеих ширинах «Позже» закрыло окно без уведомления. «Проверить задачи» показало уведомление и закрыло окно. Исходная ссылка осталась без изменений. Приватный код через MCP не передавался.

## Что осталось проверить

Из 11 запросов проверены части 1–3, 5, 7, 9 и 10. Полная страница интеграций с добавлением и настройками, договор, построение по снимку, полный UX-аудит, массовая замена самописных компонентов и работа над отдельным приложением целиком требуют самостоятельных испытаний.

Следующий эксперимент — дать агенту незнакомые формулировки в новом диалоге. При пустой выдаче повторить поиск по предметному термину или запросить каталог без фильтра. Отдельно оценивать наличие образца, пригодность для задачи и действия в браузере. Для улучшения поиска добавить синонимы, а для прав и интеграций — отдельные примеры с проверками.
