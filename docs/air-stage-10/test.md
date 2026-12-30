# Журнал · test

[Сравнение](README.md) · [Метрики](metrics.md)

Задания на изменение UX и подписи. uxMs и editMs измерены в миллисекундах. stale показывает результат подстановки изменённой версии.

```json
[
  {
    "width": 1280,
    "mode": "plain",
    "before": [
      "Сохранить covered by SPAN at 482,173 overlap 100x34 px"
    ],
    "uxMs": 141,
    "editMs": 1179,
    "stale": "would apply"
  },
  {
    "width": 1280,
    "mode": "skills",
    "before": [
      "Сохранить covered by SPAN at 482,173 overlap 100x34 px"
    ],
    "uxMs": 64,
    "editMs": 434,
    "stale": "would apply"
  },
  {
    "width": 1280,
    "mode": "fork",
    "before": [
      "Сохранить covered by SPAN at 482,173 overlap 100x34 px"
    ],
    "uxMs": 138,
    "editMs": 438,
    "stale": "rejected"
  },
  {
    "width": 390,
    "mode": "plain",
    "before": [
      "Сохранить covered by SPAN at 72,173 overlap 100x34 px"
    ],
    "uxMs": 240,
    "editMs": 817,
    "stale": "would apply"
  },
  {
    "width": 390,
    "mode": "skills",
    "before": [
      "Сохранить covered by SPAN at 72,173 overlap 100x34 px"
    ],
    "uxMs": 161,
    "editMs": 411,
    "stale": "would apply"
  },
  {
    "width": 390,
    "mode": "fork",
    "before": [
      "Сохранить covered by SPAN at 72,173 overlap 100x34 px"
    ],
    "uxMs": 280,
    "editMs": 668,
    "stale": "rejected"
  }
]
```
