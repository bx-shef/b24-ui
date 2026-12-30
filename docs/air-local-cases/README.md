# Контрольные состояния Air · этап 1

[План этапа](../air-local-stage-1.md) · [Как повторить](../../test/air-visual/README.md) · [Проверки](../../test/air-visual/cases/check.mjs)

Проверяем поведение стенда на известных примерах. Способность модели найти произвольную ошибку здесь не оценивалась. Источники сценариев — [перекрытие кнопки](../air-stage-8/example.md) и [каталог с аналитикой](../air-stage-10/README.md). Исходники форка 4c11522 проверены, сценарии написаны заново на базе стенда B24 UI. Внешние API и платные запросы не использовались.

Код проверки e2e32dc. Чистый локальный клон, Node.js v24.22.3, pnpm 11.25.0 с замороженным lock-файлом из локального хранилища, Chromium 156.0.8078.79, DPR 1. Для повторения в проекте используйте версию pnpm из package.json. Телефон эмулирован.

| Запуск | Дефекты | Исправления | Контрольные случаи | Итог |
|---|---:|---:|---:|---:|
| Первый | 6/6 | 6/6 | 6/6 | 18/18 |
| Второй | 6/6 | 6/6 | 6/6 | 18/18 |
| Временное исправление V1 в сломанной версии | 4/6 | 6/6 | 6/6 | 16/18 |

Отрицательный контроль завершился с кодом 1. В обоих размерах в центре кнопки оказался сам элемент вместо плашки. Другие 16 проверок прошли. Подмена не входит в коммит.

Оба отчёта JSON совпали целиком. Из 40 PNG побайтно совпали 39. В K3 на десктопе отличается отрисовка фоновой кнопки под затемнением. Фокус, блокировка фона и результаты действий совпали. Проверка сравнивает поведение, а не хеши PNG.

Обычный запуск подтверждения прошёл до и после изменений. Прошли ESLint изменённых файлов, vue-tsc для двух Vue-примеров и тесты рабочих процессов. Полные проверки всех пакетов не запускались.

## Сравнение

Слева дефект, справа исправление. Фрагменты сняты до действия без изменения масштаба.

### V1 · Статус перехватывает нажатие

[Десктоп](desktop-1.png) · [Сенсорная эмуляция](phone-1.png)

![Сравнение на узком экране](phone-1.png)

### V2 · Команда сокращена

[Десктоп](desktop-2.png) · [Сенсорная эмуляция](phone-2.png)

![Сравнение на узком экране](phone-2.png)

### V3 · Панель перекрывает край строки

[Десктоп](desktop-3.png) · [Сенсорная эмуляция](phone-3.png)

![Сравнение на узком экране](phone-3.png)

## Журнал двух прогонов

Совпали статусы, результаты действий и измерения. Ниже одна копия проверок. Полные PNG и report.json остаются в локальном results.

```json
[
  {
    "name": "V1-broken-desktop",
    "expected": "status blocks save",
    "checks": {
      "action": "save",
      "hit": {
        "x": 493,
        "y": 216,
        "center": "status",
        "bottom": "status"
      },
      "state": "Сохранений 0"
    },
    "fonts": [
      "Noto Sans",
      "Open Sans",
      "Open Sans Semibold"
    ]
  },
  {
    "name": "V1-valid-desktop",
    "expected": "save once",
    "checks": {
      "action": "save",
      "hit": {
        "x": 471.90625,
        "y": 218.75,
        "center": "self",
        "bottom": "self"
      },
      "state": "Сохранений 1"
    },
    "fonts": [
      "Noto Sans",
      "Open Sans",
      "Open Sans Semibold"
    ]
  },
  {
    "name": "V2-broken-desktop",
    "expected": "command truncated",
    "checks": {
      "action": "create",
      "label": {
        "text": "Создать приложение",
        "width": 116,
        "required": 145,
        "clipped": true
      },
      "state": "Черновиков 1"
    },
    "fonts": [
      "Noto Sans",
      "Open Sans",
      "Open Sans Semibold"
    ]
  },
  {
    "name": "V2-valid-desktop",
    "expected": "full command",
    "checks": {
      "action": "create",
      "label": {
        "text": "Создать приложение",
        "width": 145,
        "required": 145,
        "clipped": false
      },
      "state": "Черновиков 1"
    },
    "fonts": [
      "Noto Sans",
      "Open Sans",
      "Open Sans Semibold"
    ]
  },
  {
    "name": "V3-broken-desktop",
    "expected": "footer overlaps transcript",
    "checks": {
      "action": "expand",
      "before": {
        "x": 640,
        "y": 315,
        "center": "FOOTER",
        "bottom": "FOOTER",
        "overlap": 24
      },
      "end": {
        "x": 640,
        "y": 299,
        "center": "self",
        "bottom": "FOOTER",
        "overlap": 8
      },
      "distance": 16,
      "state": "Заказчик согласовал встречу."
    },
    "fonts": [
      "Noto Sans",
      "Open Sans",
      "Open Sans Semibold"
    ]
  },
  {
    "name": "V3-valid-desktop",
    "expected": "transcript clear",
    "checks": {
      "action": "expand",
      "before": {
        "x": 640,
        "y": 283,
        "center": "self",
        "bottom": "self",
        "overlap": 0
      },
      "end": {
        "x": 640,
        "y": 259,
        "center": "self",
        "bottom": "self",
        "overlap": 0
      },
      "distance": 24,
      "state": "Заказчик согласовал встречу."
    },
    "fonts": [
      "Noto Sans",
      "Open Sans",
      "Open Sans Semibold"
    ]
  },
  {
    "name": "K1-valid-desktop",
    "expected": "save once",
    "checks": {
      "action": "save",
      "hit": {
        "x": 471.90625,
        "y": 216,
        "center": "self",
        "bottom": "self"
      },
      "state": "Сохранений 1"
    },
    "fonts": [
      "Noto Sans",
      "Open Sans",
      "Open Sans Semibold"
    ]
  },
  {
    "name": "K2-valid-desktop",
    "expected": "expand description",
    "checks": {
      "action": "create",
      "label": {
        "text": "Создать приложение",
        "width": 145,
        "required": 145,
        "clipped": false
      },
      "description": {
        "before": {
          "text": "Здесь будут приложения, доступные сотрудникам вашей компании.",
          "width": 116,
          "required": 531,
          "clipped": true
        },
        "after": {
          "text": "Здесь будут приложения, доступные сотрудникам вашей компании.",
          "width": 436,
          "required": 436,
          "clipped": false
        }
      },
      "state": "Черновиков 1"
    },
    "fonts": [
      "Noto Sans",
      "Open Sans",
      "Open Sans Semibold"
    ]
  },
  {
    "name": "K3-valid-desktop",
    "expected": "modal blocks background",
    "checks": [
      {
        "action": "cancel",
        "state": "Интеграций 1 · Вебхуков 2 · Подтверждений 0",
        "backgroundBlocked": true
      },
      {
        "action": "escape",
        "state": "Интеграций 1 · Вебхуков 2 · Подтверждений 0",
        "backgroundBlocked": true
      },
      {
        "action": "confirm",
        "state": "Интеграций 0 · Вебхуков 0 · Подтверждений 1",
        "backgroundBlocked": true
      }
    ],
    "fonts": [
      "Noto Sans",
      "Open Sans",
      "Open Sans Semibold"
    ]
  },
  {
    "name": "V1-broken-phone",
    "expected": "status blocks save",
    "checks": {
      "action": "save",
      "hit": {
        "x": 109,
        "y": 216,
        "center": "status",
        "bottom": "status"
      },
      "state": "Сохранений 0"
    },
    "fonts": [
      "Noto Sans",
      "Open Sans",
      "Open Sans Semibold"
    ]
  },
  {
    "name": "V1-valid-phone",
    "expected": "save once",
    "checks": {
      "action": "save",
      "hit": {
        "x": 87.90625,
        "y": 218.75,
        "center": "self",
        "bottom": "self"
      },
      "state": "Сохранений 1"
    },
    "fonts": [
      "Noto Sans",
      "Open Sans",
      "Open Sans Semibold"
    ]
  },
  {
    "name": "V2-broken-phone",
    "expected": "command truncated",
    "checks": {
      "action": "create",
      "label": {
        "text": "Создать приложение",
        "width": 116,
        "required": 145,
        "clipped": true
      },
      "state": "Черновиков 1"
    },
    "fonts": [
      "Noto Sans",
      "Open Sans",
      "Open Sans Semibold"
    ]
  },
  {
    "name": "V2-valid-phone",
    "expected": "full command",
    "checks": {
      "action": "create",
      "label": {
        "text": "Создать приложение",
        "width": 145,
        "required": 145,
        "clipped": false
      },
      "state": "Черновиков 1"
    },
    "fonts": [
      "Noto Sans",
      "Open Sans",
      "Open Sans Semibold"
    ]
  },
  {
    "name": "V3-broken-phone",
    "expected": "footer overlaps transcript",
    "checks": {
      "action": "expand",
      "before": {
        "x": 195,
        "y": 315,
        "center": "FOOTER",
        "bottom": "FOOTER",
        "overlap": 24
      },
      "end": {
        "x": 195,
        "y": 299,
        "center": "self",
        "bottom": "FOOTER",
        "overlap": 8
      },
      "distance": 16,
      "state": "Заказчик согласовал встречу."
    },
    "fonts": [
      "Noto Sans",
      "Open Sans",
      "Open Sans Semibold"
    ]
  },
  {
    "name": "V3-valid-phone",
    "expected": "transcript clear",
    "checks": {
      "action": "expand",
      "before": {
        "x": 195,
        "y": 283,
        "center": "self",
        "bottom": "self",
        "overlap": 0
      },
      "end": {
        "x": 195,
        "y": 259,
        "center": "self",
        "bottom": "self",
        "overlap": 0
      },
      "distance": 24,
      "state": "Заказчик согласовал встречу."
    },
    "fonts": [
      "Noto Sans",
      "Open Sans",
      "Open Sans Semibold"
    ]
  },
  {
    "name": "K1-valid-phone",
    "expected": "save once",
    "checks": {
      "action": "save",
      "hit": {
        "x": 87.90625,
        "y": 216,
        "center": "self",
        "bottom": "self"
      },
      "state": "Сохранений 1"
    },
    "fonts": [
      "Noto Sans",
      "Open Sans",
      "Open Sans Semibold"
    ]
  },
  {
    "name": "K2-valid-phone",
    "expected": "expand description",
    "checks": {
      "action": "create",
      "label": {
        "text": "Создать приложение",
        "width": 145,
        "required": 145,
        "clipped": false
      },
      "description": {
        "before": {
          "text": "Здесь будут приложения, доступные сотрудникам вашей компании.",
          "width": 116,
          "required": 531,
          "clipped": true
        },
        "after": {
          "text": "Здесь будут приложения, доступные сотрудникам вашей компании.",
          "width": 314,
          "required": 314,
          "clipped": false
        }
      },
      "state": "Черновиков 1"
    },
    "fonts": [
      "Noto Sans",
      "Open Sans",
      "Open Sans Semibold"
    ]
  },
  {
    "name": "K3-valid-phone",
    "expected": "modal blocks background",
    "checks": [
      {
        "action": "cancel",
        "state": "Интеграций 1 · Вебхуков 2 · Подтверждений 0",
        "backgroundBlocked": true
      },
      {
        "action": "escape",
        "state": "Интеграций 1 · Вебхуков 2 · Подтверждений 0",
        "backgroundBlocked": true
      },
      {
        "action": "confirm",
        "state": "Интеграций 0 · Вебхуков 0 · Подтверждений 1",
        "backgroundBlocked": true
      }
    ],
    "fonts": [
      "Noto Sans",
      "Open Sans",
      "Open Sans Semibold"
    ]
  }
]
```
