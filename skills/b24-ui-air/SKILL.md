---
name: b24-ui-air
description: Сборка и проверка интерфейсов Bitrix24 Air в Play и Vue. Используйте для панелей, каталогов, промо, чата, ролей, расписаний и аналитики звонков.
---

# Air

Выберите ближайший сценарий по действию пользователя. Откройте [основы](references/foundations.md) и только нужный паспорт. LIVE означает наблюдение автора задачи, SCREEN означает видимое на изображении, OWNER означает решение владельца, REPO означает проверяемый контракт текущей библиотеки. Отделяйте замеры портала от требований реализации.

1. [Панель правил](references/patterns/sidepanel.md)
2. [Каталог](references/patterns/catalog.md)
3. [Промо](references/patterns/promo.md)
4. [Акценты](references/patterns/accents.md)
5. [Лимиты](references/patterns/limits.md)
6. [Ввод](references/patterns/composer.md)
7. [Имитация голоса](references/patterns/voice.md)
8. [Роли](references/patterns/roles.md)
9. [Сценарии](references/patterns/scenarios.md)
10. [Звонки](references/patterns/call.md)
11. [Форма компании](references/patterns/company.md)
12. [Список компаний](references/patterns/directory.md)

Сверяйте каждое имя с метаданными установленной версии. Назовите отдельно компоненты, композицию, прикладное состояние и пробелы. Покажите переходы и обратный путь с клавиатуры. Изменяйте пользовательский пример точечно. Блок Play каждого паспорта можно вставить в App.vue с обёрткой B24App, в Play она есть автоматически. Примеры иллюстрируют основной поток локально. Для приёмки пройдите также крайние случаи, перечислите непроверенные.

В MCP найдите id через b24-ui-search-design-patterns, затем используйте b24-ui-get-design-pattern, b24-ui-get-design-tokens и b24-ui-get-interaction-contract. Ссылку Play и код вернёт b24-ui-get-composition-example. Проверяйте имена через b24-ui-validate-component-usage. В b24-ui-review-interface передавайте номера только фактически выполненных проверок.
