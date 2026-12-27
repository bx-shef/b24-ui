# Play · ручная приёмка 21 декабря

> Архив AI Play. Действующий [план MCP и Skills](agent-design.md). В Play остаётся ручной редактор.

> **Архивная версия.** Для новых работ и приёмки используйте [единый план Play](play-roadmap.md). Ниже сохранены решения и результаты на момент проверки.

[Песочница](https://b24-ui.bx-shef.by/play/) · [Образцы](play-air-examples.md) · [Цели](play-air-visual-plan.md) · [Задача #548](https://github.com/bx-shef/b24-ui/issues/548)

## Готовые примеры после [#557](https://github.com/bx-shef/b24-ui/pull/557)

20 декабря 2026, коммит `a7137649`, Chromium. Все четыре файла отправлены через чат на сайте с одной командой «Собери интерфейс по кадру. Сохрани тексты, расположение и главное действие. Используй компоненты B24 UI, без сети». На каждый получены код и ответ проверки с HTTP 200. Сервер подтвердил deepseek-flash и deepseek-v4-pro. Отмена на сайте вернула исходный пример. Ссылки сохраняют полученный App.vue. В них нет исходных изображений и истории диалога.

| Пример | Сборка и проверка кода | Что проверять |
| --- | --- | --- |
| [Офисы][office], #462 | 8,36 с + 5,79 с | Нажать «Открыть», затем «Создать офис». Окно закроется с локальным подтверждением. На кадре 996×561 окно 904×521, начало (46, 20). Сдвиг относительно эталона на 34 px вправо и 13 px вниз. Карта и знак заменяют исходную иллюстрацию. |
| [Каталог][catalog], #461 | 8,15 с + 3,07 с | Нажать «Каталог», создать пример приложения, проверить поиск, пустую выдачу, очистку, карточку и возврат с сохранением запроса и фокуса, Escape. Поповер 560×700 с началом (333, 95) на 1440×900. Фон упрощён. |
| [Интеграции][other], #460 | 15,97 с + 20,58 с | Все пять заголовков, ID 4 и 2, названия приложений совпали. Закрытые значения пусты. Проверить пустую выдачу, очистку и выбор строки. На телефоне столбцы прокручиваются внутри таблицы. |
| [Скрипт звонка][hold], #433 S12 | 12,76 с + 7,31 с | На 1920×889 открылась правая панель шириной 1133 px с началом (771, 16). Сохранение закрывает её локально. Проверить повторное открытие и Escape. Нет переключателя «Автообновление», вместо списка флажки, отсутствует невыбранный вариант «Все клиенты». |

Проверка сайта и измерение размеров выполнялись отдельно. Для измерения сохранили выданный код без правок и запустили локально в Play при исходном размере iframe и при 390×844. На обеих ширинах прошли перечисленные основные действия. Ширина мобильных окон промо, каталога и скрипта составила 390, 370 и 390 px соответственно. Внешнего горизонтального переполнения не обнаружено.

Это один итоговый прогон после #557. Предыдущие прогоны ниже выполнены на других версиях. По ним нельзя утверждать, что результат стабильно повторяется на произвольных изображениях. Проверка модели видит код и не подтверждает визуальное сходство. Для ручной приёмки нужен ещё один незнакомый экран. Отдельно открыт [#558](https://github.com/bx-shef/b24-ui/issues/558) по девятому примеру Form в плановой проверке каталога.

## Условия

Открыть Play в свежей вкладке. Вход не нужен. Для каждого экрана начинать с чистой вкладки. Использовать только открытые или обезличенные данные. По нажатию «Отправить» скриншот получит DeepSeek Flash. Описание кадра, код и задача идут текстовому помощнику. Тексты, попавшие в результат, могут войти в ссылку примера. Не публиковать исходные архивы и приватные ссылки на рабочие данные.

## Что попробовать

1. В чате нажать «Скриншот» или вставить изображение. Взять промо из [#462](https://github.com/bx-shef/b24-ui/issues/462), затем отдельно каталог из [#461](https://github.com/bx-shef/b24-ui/issues/461). Отправить «Собери интерфейс по кадру. Сохрани тексты, расположение и главное действие». В промо открыть окно и нажать главное действие. В каталоге проверить поиск и закрытие, создать пример, найти карточку, вернуться и нажать Escape. Сравнить с оригиналом и контрольными ссылками. Анимация, невидимые состояния и обработчики по одному кадру неоднозначны.
2. Повторить с [«Интеграциями» #460](https://github.com/bx-shef/b24-ui/issues/460), теперь по схеме списка. Проверить заголовок, поиск, структуру таблицы, нижние действия и мобильную ширину. Не засчитывать только похожий текст, неработающие элементы или возврат шаблона.
   Отдельно взять S12 из архива [#433](https://github.com/bx-shef/b24-ui/issues/433), где показан редактор скрипта с раскрытым списком. Для этого кадра специальной схемы нет. Оценить расположение окна, заголовок, переключатель, выбор клиентов и сохранение. Во втором диалоге с этим же кадром спросить «Какие здесь ошибки UX?». Проверить, что код сохранился.
3. На [ссылке встречи][meeting] открыть окно, попросить «Проверь UX. Что видно по коду и что нужно перепроверить в браузере?». Редактор не должен измениться. Затем «Измени только заголовок окна на План встречи». Проверить заголовок открытого окна. Попросить «Измени размер иллюстрации для телефона». При отсутствии управляемого элемента нужна честная граница или согласованная замена слота.
4. Поменять описание вручную, дождаться сохранения, затем попросить «Переименуй кнопку Показать итоги встречи в Открыть план». Вернуть последнее изменение командой «Верни как было». Проверить, что описание и более ранние изменения сохранены. Скопировать код, открыть ссылку в чистой вкладке и повторно открыть окно.
5. В примере ниже ввести текст, попросить «Сделай поле многострочным, сохрани v-model». Проверить предлагаемую замену до применения, привязку после и отмену. «Проверь UX и исправь» разрешает правку. «Проверь UX» только объясняет. Данные, введённые в поле, не должны попадать в запрос вместо кода.

```vue
<script setup lang="ts">
import { ref } from 'vue'
const note = ref('')
</script>

<template>
  <B24Input v-model="note" placeholder="Комментарий" />
  <p>{{ note }}</p>
</template>
```

## Как оценивать

При больших изображениях Flash получает уменьшенную копию (длинная сторона до 1600 px, при необходимости до 720). В запросе указывается размер этой копии. Для сопоставления с оригиналом задайте размер области предпросмотра вручную. Автопроверка кода не сравнивает пиксели с исходником.


Для повторяемости проверять каждый сценарий трижды. Фиксировать запросы к Play, время и расход провайдера при наличии отчёта. Размер кадра — область iframe. Сравнить исходные 996×561 и 1440×900, затем 390×844. Отдельно записать различия в геометрии, текстах, иллюстрациях, числе действий и сбросе данных. Успех сборки не заменяет проверку поведения. Замеры видимых узлов относятся к текущему состоянию, не доказывают работу скрытых состояний или полную доступность. Пользовательский код в iframe может исказить эти подсказки.

## Что изменено по #548

- [x] Чтение JPEG через DeepSeek Flash и передача ограниченного описания в Pro. Отдельного сервиса и ключа нет.
- [x] При запросе об UX доступны размер, горизонтальное переполнение, возможное перекрытие центра и подсказки для проверки имени видимых элементов. После автоматического применения выполняется повторный замер при наличии размеченных элементов. В сообщения из iframe не включаются значения полей, подписи и HTML.
- [x] Команды adapt для B24Icon и B24Button, convert для совместимых B24Input и B24Textarea. Динамический размер и неоднозначные привязки защищены. История учитывает до четырёх применённых задач в текущей непрерывной серии изменений.
- [ ] Сравнение после выкладки и фиксация дефектов.
- [ ] Решение владельца по ручной приёмке.


## Обнаруженный дефект #550

При проверке сайта после #547 Pro верно объяснил, почему в примере встречи не работают primary-label, secondary-label и @primary, но на просьбу исправить вернул только совет. Поэтому на [примере встречи][meeting] нужен отдельный сценарий.

1. Открыть окно и отправить «Исправь primary-label, secondary-label и @primary на слот действий. Сохрани обе подписи, тост и открытие окна».
2. Проверить разницу и подтвердить перенос. Кнопка «Позже» закрывает окно, «Проверить задачи» показывает тост и закрывает окно. После каждого действия пример можно снова открыть.
3. Попросить уменьшить стандартную иллюстрацию на телефоне до 96 px. В широкой области остаётся ширина 16 rem. Отменить сначала изменение размера, затем перенос кнопок. Сравнить с исходным кодом.

Редактор поддерживает две статические подписи и локальный toast.add с текстовым title. Перенос произвольного обработчика, динамических подписей и перезапись существующего #actions отклоняются. Изменение размера стандартного персонажа не перезаписывает пользовательское оформление b24ui.

## Первые результаты на сайте после #547

20 декабря, браузер Chromium, ответ провайдера deepseek-v4-pro. На исходной ссылке аудит не изменил код. Изменение заголовка открытого окна и отмена прошли без перемонтирования. На вопрос о B24Chip.text получен верный тип string | number, показан пример числовой привязки.

Те же два подробных [текстовых задания](play-air-examples.md) вместо HTTP 502 вернули HTTP 200. Промо — 3,42 с на сборку и 4,38 с на проверку кода. Каталог — 2,96 и 4,16 с. Это сборка по схеме. В Play обе замены применились после подтверждения перезапуска, одна отмена вернула стартовый пример. Полученный код дополнительно проверен в локальном Chromium. Промо 904×521 и 390×502. Каталог 560×700 и 370×700. Кнопка промо, поиск, очистка, переход в карточку, возврат фокуса и Escape прошли. Точечные правки вернули changes для нужной подписи и подсказки. Измерение времени включает сеть, не включает время на подтверждение.

## Скриншоты после #549 и до #552

20 декабря в Chromium загрузили изображения с командой «Собери интерфейс по кадру. Сохрани тексты, расположение и главное действие. Используй компоненты B24 UI, без сети». Во всех трёх ответах сервер подтвердил deepseek-flash и deepseek-v4-pro.

| Кадр | Что произошло | Изменение по [#552](https://github.com/bx-shef/b24-ui/issues/552) |
| --- | --- | --- |
| Промо #462 | 8,07 с до черновика, проверка 502 через 4,41 с. Окно 904×521 при 996×561, создание и отмена сработали. | Пустой список исправлений проходит без повтора. Неверный формат допускает один платный повтор в пределах лимита. Причина конкретного 502 без серверного лога неизвестна. |
| Каталог #461 | 14,34 с. Описал макет, код отсутствовал. | Распознавать «Вайбкод» поверх портала и запрашивать код повторно при ответе без результата. |
| Интеграции #460 | 502 через 17,62 с после чтения кадра. | Общая композиция списка на B24Table для 2–10 столбцов и до 20 видимых строк. Поиск, выбор и страницы локальные. Теперь это известный случай. |

На S12 из #433 первый запрос прервался через 5,21 с на этапе чтения изображения. В #552 уточнены лимиты описания кадра и формат координат. Области с ошибочной геометрией отбрасываются, число пропусков передаётся вместе с оставшимися областями. Если корректных областей нет, сборка останавливается. Повторно отправлять фото автоматически нельзя.

На тестовых данных списка в Chromium при 1440×900 и 390×844 проверены фильтрация до пустого состояния, очистка и выбор строки. Фон портала упрощён. Личные данные и скрытые ячейки следует оставлять пустыми. Границы окна фиксированы композицией. Оценивать совпадение нужно на итоговом кадре отдельно от успешности запросов.

## Проверка сайта после #551 и #553

20 декабря в Chromium с реальным deepseek-v4-pro провели по три полных прогона каждой последовательности. Время указано по запросам к Play, без загрузки страницы. Сервер не возвращает отчёт о стоимости.

| Последовательность | Результат |
| --- | --- |
| Ссылка встречи, исправление действий, проверка обеих кнопок, уведомление, уменьшение иллюстрации и две отмены | 3 из 3. Запросы на перенос заняли 2,40–3,30 с. |
| Ссылка встречи, ручная правка описания, изменение подписи через чат, копирование, отмена, повторное открытие штатной ссылки | 3 из 3. Проверено точное совпадение кода в буфере. В новой вкладке сохранились оба изменения. |
| Поле с текстом «Мой черновик», замена на многострочное, новый ввод, отмена | 3 из 3. Сохранились введённый текст и привязка. |

Прогоны с изображениями сразу после #553, до исправления [#554](https://github.com/bx-shef/b24-ui/issues/554). Вложение и отмена проверялись на сайте. Полученный App.vue дополнительно открывали в отдельной локальной сборке Play с размером iframe, равным кадру, и на 390×844.

- #462. Сборка 7,63 с, проверка 7,10 с. Окно x=46 y=20 904×521, эталон x=12 y=7 904×525. Иллюстрация упрощена. В мобильной версии ширина 390. Действие закрывает окно с подтверждением.
- #461. Сборка 9,17 с, проверка 5,95 с. Поповер x=333 y=95 560×700, совпадает с контрольной композицией. Ширина на телефоне 370. Поиск, пустая выдача, очистка, карточка, возврат запроса и фокуса, Escape прошли. Фон портала упрощён.
- #460. Один отказ чтения изображения через 4,46 с. Повтор вернул код за 5,37 с, проверка заняла 5,57 с. Пропущены три заголовка пустых или скрытых столбцов. Модель ошибочно назвала отсутствующей колонку select, объявленную в script setup. В #554 уточнены инструкции обеим моделям.
- #433 S12. Сборка 7,28 с, проверка 6,48 с. Несмотря на HTTP 200, тест провален. В слоте триггера B24Modal оказалось поле. Самопроверка верно описала дефект, но не могла менять структуру.

В #554 для команды сборки по кадру проверяются кнопка открытия и содержимое окна. При неверной структуре Pro получает одну попытку исправления. Форма panel генерирует B24Slideover с телом, нижними действиями и кнопкой повторного открытия. В упрощённой форме только первое окно верхнего уровня открывается автоматически. Проверять закрытие, повторное открытие и Escape. «Сохранить» в макете закрывает окно без записи на сервер. Для переоценки точности нужны новые кадры, которые не использовались при доработке.

## Что проверить после #556

После #555 оба основных кадра снова прошли проверку действий на исходной и мобильной ширине. Для S12 из #433 первая сборка завершилась 502. При повторе окно открылось, работали кнопка сохранения, повторное открытие и Escape. Окно по центру имело ширину 512 при 1920×889 вместо боковой панели. Для #460 Pro скопировал строку из инструкции. Функциональный тест поиска прошёл, сравнение подписей провалено.

В [#556](https://github.com/bx-shef/b24-ui/issues/556) убраны вымышленные строки из инструкции. Заголовки и значения сверяются с текстом распознанных областей и задания. Короткие числа проверяются как отдельные слова. Неподтверждённые ячейки остаются пустыми. Это не проверка соответствия каждого значения конкретной строке. Для #460 отдельно сверить ID 4 и 2, «Локальное приложение», «Входящий вебхук», все пять заголовков и отсутствие имён в закрытых ячейках.

Когда Flash сообщает, что справа открыта панель, Play использует B24Slideover. Если распознаны её границы, ширина задаётся в процентах экрана в пределах 30–90. При отсутствии измерения принято 55%. Кнопки внизу нужны только при наличии их на кадре. Для S12 сверить положение панели, заголовок, переключатель, отмеченные типы клиентов, действия. В макете допустима раскрытая группа флажков вместо выпадающего списка. Сохранение и отмена закрывают панель без записи данных.

После двух ответов с неверной структурой для сборки всего экрана можно проверить текстовый черновик и отказаться от замены. Не считать такой результат успешной сборкой. Для запроса «Собери только панель» не предлагать текст фона. Расход API ограничен сервером, при 429 дождаться нового окна запросов.

[meeting]: https://b24-ui.bx-shef.by/play/#eNqNVN1OE0EUfpXJ3BQSaBPlqilGMVxoohLlcm+W7rQuTnc2M7OIaZpAE2MM3HjnlbxCBStYaXmFmTfyO7NsKYYQkqa7e76f853umfb5szyv7xWCN3nLtHWaW2aELXIm46y7HnFrIv4kytJerrRlfaZFhw1YR6seq0FWi7Ioa6vMWKZykbF1Iix1YmnEcgVYFeN7nRVGbNPtEpBWo2wGazxY0ctlbAWeGGttPFrbgr96pZJYUoWxvdWeSoRsUg+EokvES8imVgrU3Hc/dDN35i6YO/WHfugP3Nh/occzNwvYqT+qVKbYmQt/ENuN3F/QDv0xc1eQgg35gbuAEUrnwH+5EflVFokoR0gVRXInkFzC4aubugs3Yf4QhZ9wgDGDlqKR6cwf+G/gTEO3IeXDh1qOwUIG9xt6SCgzZRgGGu5I5I/85zpzJzcJ/THQMbW7QlhqOoFdyA7D0obcR6BPgP5h4XKJwhQNx/VqnlynvVh/WpXxjpBhogf9DEbgLSe3hZCdY4xxxXl67U37RBtQj5NkqV++uiar4Q0M3QSjHKHbCLEv/xtn3rbGBsulaViVclk2CmtVhoVdaD+BAqoyNcLfuRkRZ20llYYoTvXqdUhUG+UiNm5tImqtxsKm8hUcDszeSbv1XaMynKA+ySLeVr08lUK/CcuBA9RkASEsllJ9fBlqVhdipaq334v2hzvqu2afahHf0sIIvSciPsdsrLvClvDmu9diH/dzEAemkGDfA74VRsmCMpa0jSJLEHuBF9K+CGc/zbrbZnPfisxUQ1FQYg4CP+L4P3h+z+g3cR/X14IuygZ88A8ytA7o

[office]: https://b24-ui.bx-shef.by/play/?view=preview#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

[catalog]: https://b24-ui.bx-shef.by/play/?view=preview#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

[other]: https://b24-ui.bx-shef.by/play/?view=preview#eNqNV91u48YVfpVT+UJUl5Qtr9dNaNlNk/YiaItetHeWL8bkSJou/0qOJLuCgWwWaVFs0AC5KlCkxQJ9AKeNWyfpJq9AvVG/M0NSpOwi8WJl8cycc75zzjcfx+veT7JsuFzInt8bF0GuMk2F1IuMIpHMTic9XUx6Z5NExVmaa1pTkMbZQsvQpVxOXVoJHczphqZ5GlMfcfqTJEiTQtNcilDmBZ3S+aT3/k8nPXfSK/9eflN+vfm4/A9+/7O83XxY3vGzXfysvMUCzOWb8r68s8bX2Pn55hV23m8+saZPsfpF+e/ybvPh5tWkd1FnDGQUmXxIeGS22v1/RYivEJUTv8H3Oyq/3XyAIF/jAWFa6aqPCxchDlshPt18hL1fbD7Z/Al7vySgvAOsjzYvy686jlswabSIEwNnTSr0qV/ISAa671adgaVPNy4Nh8OqVcNYZI5jH1xKBnR6Rs662u6SCAJZFGn+c3kN36mSUdinJ5TQzWDQpM3TFec0rbDxYHEBoI6mMDmk/NXlbwFmyGP7WaJzJQveaD2WIlrIGsB5K5NLZuliMOCcdcrfLWR+jZzgg9PvN2ZbrgztyjhZxJcyP784c84vmj2ZmMnKc9QYIxUrXVsPGvNURVrmJl7NQccxELnmoV3mIthk6j/nilR4MSzSWDpsqpeGOv1FupL5e6KQzmCokiBahGiBKWVoihyiKTHWOjv5ZzvgRcIwd8D8Uug52njljFz7PZAqcmrwVexIJjM9p31bqzW2Qi9VoS4j7sxO8J0wRaQC6TjcRWshj0YD+mE7rGuaXC13VjifOb7OuanbtYsXLtlk67bnKY0w80kyXSSBVmlCOp3NIukws+1oB7SeJNSMvfHrGra9Zkr+eHe1mqLSMmYI5vcPTk8Nf306B3G7DsxscP9mkoz3rXpBq/AAvywSWuKJaBwLlVAQiaKAoAmVe5EqtJE1ws+4QECUVD3CYE9c88yW0Vn5l/KN0at/QTtuN3+ADtyP97HQ2vbu4dH7CQZGSy9OQxkhnWntpEeAE8h5GiEwrOU/WH42H0PBPsDJKr+FutxvXrCYkMiV8CJxadyNYpoVs4mA4Lb8HMp1DwTQrKaslTddgOBF7K+84xEW9rf17O8UNA7VstOPUGjR9OPBjnQp82mUrrwrTyx02tloi/6NYLr6lebBpfoGGD7HhqXiNCwYjb7m0j5DEX/khqIuaDBk+Q2K+xLazpL8zU4eZKqnSnuWBR6fZURaswTQzQMHC+69uQyeX6ZX5JuZeIY48GqY1FCS9SLN1UwlIoJwDBh+Zxr98jVPzL5PiDVx1wcmKFmP3llkKFzupKwOzSN5ttOqZ9ah8NZcd7s9rH1Mq/08TVOcoq5jkYnkrPwb+PNfvDi57WgxrdfbE1iJ0s0NdAl2o6qNDceLAzwIWbFVLbm8LI1wYjEGvC9fVINFpEa1vjPaWdVfcwMAwW/Z3bwkalRWdR+PgNa8u9Aa4rQ9PQh2h/f2K/x/iXf3Ld8hqFC/NwSIDT9Vwf0MGT9nGkPqeIABxPV5ZfS8ByN6LNtrnEvO9nLz5++X64wVHgXt5nvy5NF8vzajaomLEewHkoF7FG1edBrJSuGzmvLhPH/m0ujApcODi5aAxEV1ujuJx/s7ZGqTDUNoSed4n3UWXzvcxWOhr6EORZBmMoRlWCsw3jCxyHEKfPJGx9nVCcUq8eZSzebaB8KDcDk/wfjDUCUzGLCFjpcrOsDX4TG+ndClCJ7PcrQQr6FIJVLk3iwXoZKJdkajZ6GcuXujp4eHz9529w6nR28fC1xd2hCqAhhKK3cgogB3DwbAr1QkHrSAHKBzgMIfXQR7Uk6R5YQvfykueHtPnz7FjjSH+HoMa1GgjLfgaz4O8K8Dpr7pbS22+UAH5qCjuPhNI4msIlKzxDMDBVpUK/MTs+StcpH5xJ8nNOOvo0OGue2izdzNO0KGaZpoj9nq0+Ezdmlk34YUyfVqjmPcuLKww6/dgNUckB5WbBDU4XyaqzCUuLa2ITSFtmCMRuyn5ZX2dC6SYprmsU+LLJN5gOtYuyieh6WQrZmpgvjvxDJUghzcx7yVCvXcpx/x2Kq7SpuJ2+mChg0rgZzjtLduGdMihAVgCPEYh3caYtr/WPl+KGXm4N4asWbg8neZ4sWFPysAuELlqYSJ7hVa5MjAR7bbSRtDzwdtHlVG3KL47wkL7sj0qyrCu4zS4LlPZvIV3JrF8i0pZPBoFr71fZ/tltmVl+IrknH8f9RB59DPAq+TsI73oIng8Ra9bQrcjuzAoEwsOlCb3s3/AERxXRE=

[hold]: https://b24-ui.bx-shef.by/play/?view=preview#eNqtVd1OE1EQfpWxXqCJS6WUC2shio/gJfViuz0LK9vdze5poSEkUGLUQESJRmMCCrxAUSqVn/IK57yCT+I3u5QtpSQk2osmM+ebb/5nlzJPg2C0XhOZQqYYWaETSIqErAXkmt7sZCkjo1JmquQ51cAPJS1RKGxaJjv0qzQCs5GSZ/leJMkPhDdGk/x+T4Y1cb/kFbMJIcwhSFENXFMKSETFilMnyzWjCC6iwLSE0TDyFBj52BvhV5zO5Z+7TkX4dRFS3aj6FeEW2A1MYm+lDEV4hxg6s3MSouMhdpKOdFmr9tWZ6qgfqq1X9KpqqRO9oc70uvpNEI/1Ch7PdZPUETBdYI9VCySFci5fc2C/REhNCk8WaKRaKSwYMxOP6gsv7lB51pi5K4Sds/OQpFiUkMfHxyFUzHC+EL/nHuYmclZPFYMW5hwp7ow8oLJfaYAU6UKYE2ZFhCwuGhMUoA5Q2r4vY6XtikXiP2MhNAOaNQMjRy9rkXTshmEhOBSHeWj5snJJ7aZrUvoe2lgWLhdjRzc5Z72um3oDaWZTdK81dJcDu9QPtCmNxPLdOJDxPpcxPJhSu+qr+q6+qG9qj9RntaV21DZU7+meXrupHfeL2WCQaGyUYNjSrxmouoRutdCon2gUmsXSECN47QJ0GAMY2OJk9arefEBwzgQXOp6AtjrQm6Q6hMZ31ak6BwAR6nejw6g/weKEwR11ymbHLIHjDHVtsZa52/DVBEmX/qx8JLAecKRQdXqBwJBDaYNkjeCyGxMyj+o8JiZIvACC0WQW1O2Ig4/D7nkH4jApoX6j2qmnt2nKg+xDs/qAeUDIXK4Yj3Q2E0fnvB8ofwcqRJo6iMn05lC6PV6pq7VBG64hMZ7P5oQ1X/YX0wHdZijGAdn02et1XsmKsM2aK4266dZ4tfnCXJnhm2m3ktE5wEw0VfsfyfbVr4Fqc6SoIG/UfyDmDhyj4TyKIL49aVr79JjduvJbvAz9lrd1XMziQKR3JHvlxg+cluSi9RsPOVK76NKruF88Y8mhwrXxQzyaTmgEoVM1wwa0TyzXseZ7nwJ8eGzTja7Fd8MdTDaCj30/eSRw73GtG4bnG6bFx/V2jq4lXsz2f7ySL95FqfqwmeW/I4ZClA==
