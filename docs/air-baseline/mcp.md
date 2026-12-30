# MCP B24 UI 3.2.0 в первом прогоне

[Отчёт](README.md) · [Снимок Skills](https://github.com/bx-shef/b24-ui/tree/a0e3b4ea68cc14d3843f664304217b2787d9117e/skills)

Срез ответов для повторного сравнения. Из поиска b24-ui-search-design-patterns выбраны пять ID. Для каждого ниже приведены композиция, компоненты, контракт и код примера из get-design-pattern, get-interaction-contract и get-composition-example. Ссылки Play опущены. В конце перечислены неподтверждённые имена из validate-component-usage. Кадры и код приложения в MCP не отправлялись.

## get-design-tokens

```text
# Токены Air

REPO Используйте семантические варианты B24Button. Основное действие air-primary, вторичное air-secondary-no-accent, опасное вне подтверждения air-primary-alert, градиентное промо air-boost. Для фона выбора --ui-color-design-tinted-bg, для декоративного кольца --ui-color-accent-brand-blue и --ui-color-design-filled-copilot-bg. Проверьте наличие переменных в теме, контраст в обеих темах и forced-colors. Не используйте их как универсальные цвета текста.

**Подтверждение опасного действия**

Для удаления, потери доступа или несохранённых изменений используйте B24Modal с confirm.warning = true. Красный градиент отмечает риск, а синяя кнопка выделяет рекомендуемый выбор. Не ставьте air-primary-alert на кнопку подтверждения. Назовите объект и последствия, предложите отмену.

Для компактного подтверждения используйте confirm.label и confirm.cancel. Основная кнопка синяя слева, отмена справа, на шторке основная сверху. Промо с иллюстрацией собирайте через B24PromoModal.

В предупреждении с выбором передайте B24Modal массив confirm.actions. Первым можно поставить безопасный выход cancel. Для двух операций нужны разные ключи confirm и alternative. В #risk опишите последствия. Не подменяйте альтернативное действие заблокированной кнопкой.

Для ознакомления с условиями перед операцией используйте B24Modal с confirm.actions и layout: 'illustrated' внутри confirm. В #illustration передайте только декоративный рисунок, в #body — доступный текст и ссылки, в #finePrint — дополнительное пояснение. Для опасного действия сохраните warning.

Композиция примеров использует gap-2, gap-3, p-3, rounded-xl, flex-wrap, overflow-auto. Это решения примеров, не измерения портала. Узкий viewport определяется внутри iframe. Проверяйте 390, 767, 768, 1280 CSS px, увеличение текста, Tab, Escape и возврат фокуса. Контраст обычного текста от 4,5:1, крупного текста и значимых контуров от 3:1. Движение только с учётом prefers-reduced-motion.
```

## catalog

B24Popover, B24Button, B24Input, B24Skeleton, B24Empty, B24Slideover

LIVE При ширине 390 окно шириной 560 обрезалось. REPO B24Popover с #content у триггера, arrow рисует указатель на якорь. Назад — отдельная B24Button. Поле B24Input, карточки, B24Skeleton, B24Empty. На узком экране ограничить ширину и высоту или перенести тот же поиск в B24Slideover.

Открыть → найти → карточка → Назад с тем же запросом и фокусом. Отличать ожидание от нуля совпадений и ошибки с повтором. Игнорировать устаревший результат. Escape возвращает к триггеру. Скролл внутри выдачи.

```vue
<script setup lang="ts">
import { ref, computed, nextTick } from 'vue'
const query = ref('')
const selected = ref('')
const status = ref('ready')
const search = ref<HTMLElement>()
const heading = ref<HTMLElement>()
async function choose(name: string) {
  selected.value = name
  await nextTick()
  heading.value?.focus()
}
const results = computed(() => ['Календарь', 'Почта', 'Склад'].filter(name => name.toLowerCase().includes(query.value.trim().toLowerCase())))
async function back() {
  const index = results.value.indexOf(selected.value)
  selected.value = ''
  await nextTick()
  search.value?.querySelectorAll<HTMLElement>('[data-result]')[index]?.focus()
}
</script>

<template>
  <B24Popover arrow>
    <B24Button label="Каталог" />
    <template #content>
      <div class="w-80 max-w-[90vw] max-h-[70dvh] overflow-auto p-3 space-y-3">
        <template v-if="selected">
          <B24Button label="Назад" @click="back" />
          <h2 ref="heading" tabindex="-1">{{ selected }}</h2>
        </template>
        <div v-else ref="search" class="space-y-2">
          <B24Input v-model="query" aria-label="Поиск" placeholder="Поиск" />
          <select v-model="status" aria-label="Состояние примера">
            <option value="ready">Готово</option>
            <option value="busy">Загрузка</option>
            <option value="error">Ошибка</option>
          </select>
          <B24Skeleton v-if="status === 'busy'" class="h-10 w-full" />
          <B24Button v-else-if="status === 'error'" label="Сбой. Повторить" @click="status = 'ready'" />
          <B24Empty v-else-if="!results.length" title="Ничего не найдено" />
          <div v-else class="flex flex-col gap-2">
            <B24Button v-for="name in results" :key="name" :label="name" data-result @click="choose(name)" />
          </div>
        </div>
      </div>
    </template>
  </B24Popover>
</template>
```

## promo

B24PromoModal, B24Button

REPO B24PromoModal показывает василёк один раз за открытие, 3,6 с с учётом prefers-reduced-motion. OWNER Видео исключено. SCREEN Офис с полупрозрачной рамкой, арт в #character, преимущества в #body, градиентная B24Button color="air-boost". Не угадывать анимацию и точные цвета. actions с onClick или #actions="{ close }", нет primary-label и @primary.

Сразу показать текст и доступные действия, не ждать анимацию. Декор скрыт от чтения. Действие → локальный результат → close(). Уместить длинный текст на телефоне. Escape и фокус обратно. Было на 390 px — плавающий переключатель «Код» закрывал последнюю строку. Держать управление Play вне области результата. Проверить длинный текст, доступность действия после прокрутки и возврат фокуса.

Слот #character инертный. Оставьте ссылки в #body. Если версия поддерживает character=false, этот параметр убирает область декора. Для статичного штатного знака используйте animation=false. Проверьте наличие параметров по метаданным.

```vue
<script setup lang="ts">
import { ref } from 'vue'
const active = ref('')
</script>

<template>
  <div class="flex flex-wrap gap-3 p-3">
    <B24PromoModal v-for="title in ['Новые возможности', 'Офисы']" :key="title" :title="title" description="Организуйте рабочий день команды">
      <B24Button :label="title" />
      <template v-if="title === 'Офисы'" #character>
        <svg viewBox="0 0 100 100" aria-hidden="true" class="w-24 rounded-xl border border-current">
          <path d="M20 85V12H65V45H82V85Z M30 30H52 M30 45H52 M30 60H52" fill="none" stroke="currentColor" stroke-width="5" />
        </svg>
      </template>
      <template #body>
        <ul><li>Свободные места</li><li>План встреч</li></ul>
      </template>
      <template #actions="{ close }">
        <B24Button color="air-boost" label="Выбрать" @click="active = title; close()" />
      </template>
    </B24PromoModal>
    <p role="status">{{ active }}</p>
  </div>
</template>
```

## sidepanel

B24Slideover, B24Card, B24Switch, B24Tooltip, B24Popover, B24Button

LIVE В портале при 768 px видна боковая полоса, при 767 исчезает. В 716 кнопки ещё слева, между 481 и 480 уходят наверх. Это измерения оболочки, не настройки библиотеки. REPO B24Slideover по умолчанию использует side="bottom". Для боковой панели явно задать side="right", управлять через v-model:open. При sheet=true (по умолчанию) ниже 768 CSS px доступного viewport (в том числе iframe) становится нижним листом, side игнорируется, экземпляр тот же. Заголовок и #footer вне прокручиваемого #body. Карточки B24Card, B24Switch, подсказка B24Tooltip, выбор людей в B24Popover.

Просмотр → копия для правки → проверить → сохранить или отменить. Не менять оригинал до сохранения. При грязном закрытии запросить подтверждение. Сначала Escape закрывает вложенный выбор и возвращает фокус, затем панель. Сортировка кнопками и сохранение по стабильному id, при смене ширины сохранить форму и прокрутку.

```vue
<script setup lang="ts">
import { ref, computed } from 'vue'

const open = ref(false)
const edit = ref(false)
const confirmLoss = ref(false)
const saved = ref([{ id: 1, label: 'Проверка адреса', active: true }, { id: 2, label: 'Согласование', active: false }])
const draft = ref(saved.value.slice())
const dirty = computed(() => edit.value && JSON.stringify(saved.value) !== JSON.stringify(draft.value))

function close(value: boolean) {
  if (!value && dirty.value) {
    confirmLoss.value = true
    return
  }
  edit.value = false
  open.value = value
}
function cancel() {
  edit.value = confirmLoss.value = false
}
</script>

<template>
  <B24Slideover side="right" :open="open" title="Правила заказа" @update:open="close">
    <B24Button label="Открыть правила" />
    <template #body>
      <div class="space-y-3">
        <B24Card v-for="(item, index) in edit ? draft : saved" :key="item.id">
          <B24Switch v-model="item.active" :label="item.label" :disabled="!edit || confirmLoss" />
          <B24Button v-if="edit && index" :disabled="confirmLoss" :label="'Поднять «' + item.label + '»'" @click="draft.splice(index - 1, 0, ...draft.splice(index, 1))" />
        </B24Card>
      </div>
    </template>
    <template #footer>
      <div v-if="confirmLoss" class="flex flex-wrap gap-2">
        <p class="w-full" role="alert">Закрыть без сохранения?</p>
        <B24Button label="Продолжить" @click="confirmLoss = false" />
        <B24Button color="air-primary-alert" label="Сбросить" @click="cancel(); close(false)" />
      </div>
      <div v-else-if="edit" class="flex flex-wrap gap-2">
        <B24Button label="Сохранить" @click="saved = draft; cancel()" />
        <B24Button color="air-secondary-no-accent" label="Отменить" @click="cancel" />
      </div>
      <B24Button v-else label="Изменить" @click="draft = saved.map(item => ({ ...item })); edit = true" />
    </template>
  </B24Slideover>
</template>
```

## confirmation

B24Modal, B24PageFeature, B24PromoModal, B24Button, B24Icon

REPO B24Modal с confirm для решения перед действием. Для короткого вопроса достаточно названия объекта и последствия. Когда нужно разобрать несколько последствий, используйте illustrated с #illustration и B24PageFeature. warning выделяет риск красным градиентом, основную кнопку оставьте синей. B24PromoModal подходит для рассказа о возможности, не для разрешения на удаление.

Изменяйте данные только в @confirm. Не привязывайте удаление к закрытию. Отмена и Escape сохраняют объект. При реальном запросе защитите от повторного нажатия, покажите ошибку и сохраните контекст для повтора. После успеха верните фокус в список, если кнопка исчезла. Пример показывает локальную имитацию.

```vue
<script setup lang="ts">
import { ref } from 'vue'

const open = ref(false)
const removed = ref(false)
function removeCopy() {
  removed.value = true
  open.value = false
}
</script>

<template>
  <B24Modal
    v-model:open="open"
    title="Удалить резервную копию проекта?"
    description="Вы больше не сможете восстановить эту версию."
    :confirm="{
      layout: 'illustrated',
      warning: true,
      actions: [
        { key: 'confirm', label: 'Удалить копию' },
        { key: 'cancel', label: 'Отмена' }
      ]
    }"
    @confirm="removeCopy"
  >
    <B24Button label="Удаление копии" @click="removed = false" />

    <template #illustration>
      <div class="rounded-full bg-(--ui-color-design-tinted-bg) p-5">
        <B24Icon name="i-bx24-outline-folder" class="size-14 text-(--ui-color-accent-main-primary)" />
      </div>
    </template>

    <template #body>
      <ul role="list" class="mt-4 grid gap-3">
        <li><B24PageFeature title="Текущие файлы останутся в проекте." /></li>
        <li><B24PageFeature title="Ссылки на копию перестанут работать." /></li>
      </ul>
    </template>

    <template #finePrint>
      Пример работает без доступа к файлам.
    </template>
  </B24Modal>
  <p v-if="removed" role="status">
    Удаление подтверждено только в примере.
  </p>
</template>
```

## call

B24Card, B24Button

LIVE Единая прокрутка, закреплённые якоря (не вкладки), оценка, резюме, сворачиваемая расшифровка. B24Card, B24Button, нативные details. Постоянный плеер снизу (замер 61 px, не фиксированный токен). Различать оценку 0 и отсутствие оценки null. Таймкоды, скорость и синхронизация — логика приложения.

Клик по времени меняет позицию, активная реплика определяется временем. Ручной скролл отключает слежение, кнопка возвращает его. Пауза, перемотка и смена скорости сохраняют позицию. Не переводить фокус на каждую строку. Узкий экран сохраняет последний текст над плеером. Пример имитирует время без аудиосервиса.

```vue
<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue'
const score = ref<number | null>(0)
const lines = Array.from({ length: 12 }, (_, i) => i % 2 ? 'Ответ консультанта' : 'Вопрос клиента')
const playing = ref(false)
const speed = ref(1)
const time = ref(0)
const follow = ref(false)
const active = computed(() => Math.min(lines.length - 1, Math.floor(time.value / 5)))
const body = ref<HTMLElement>()
const transcript = ref<HTMLDetailsElement>()
let position = 0
function onScroll() {
  if (body.value?.scrollTop !== position) follow.value = false
}
function scroll() {
  if (follow.value && transcript.value?.open) body.value?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  position = body.value?.scrollTop ?? 0
}
watch(active, scroll, { flush: 'post' })
const timer = setInterval(() => {
  if (!playing.value) return
  time.value = Math.min(60, time.value + speed.value)
  if (time.value === 60) playing.value = false
}, 1000)
onUnmounted(() => clearInterval(timer))
</script>

<template>
  <section class="flex flex-col max-h-[90dvh] gap-2 p-2">
    <nav class="flex flex-wrap gap-2">
      <B24Button label="Резюме" @click="follow = false; body && body.scrollTo(0, 0)" />
      <B24Button label="Реплики" @click="transcript.open = true; transcript.scrollIntoView({ block: 'nearest' })" />
    </nav>
    <div ref="body" class="overflow-auto space-y-3" tabindex="0" @scroll="onScroll" @wheel="follow = false" @touchmove="follow = false" @keydown="follow = false">
      <B24Card>Оценка {{ score == null ? 'не выставлена' : score }}. Клиент уточнил сроки поставки.</B24Card>
      <details ref="transcript" open>
        <summary>Расшифровка</summary>
        <p v-for="(line, i) in lines" :key="i" :aria-current="active === i" class="py-2 aria-[current=true]:font-bold">
          <B24Button :label="i * 5 + ' с'" @click="time = i * 5" /> {{ line }}
        </p>
      </details>
    </div>
    <footer class="flex flex-wrap gap-2 items-center">
      <B24Button :label="playing ? 'Пауза' : 'Пуск'" @click="if (time === 60) time = 0; playing = !playing" />
      <select v-model="speed" aria-label="Скорость"><option :value="1">1×</option><option :value="2">2×</option></select>
      <input v-model.number="time" aria-label="Позиция" type="range" min="0" max="60">
      {{ time }} с
      <B24Button label="Следить" :aria-pressed="follow" @click="follow = !follow; scroll()" />
    </footer>
  </section>
</template>
```

## Неподтверждённые имена

```json
{
  "App": {
    "props": [],
    "events": [],
    "slots": [],
    "models": []
  },
  "Button": {
    "props": [],
    "events": [
      "click"
    ],
    "slots": [],
    "models": []
  },
  "Input": {
    "props": [],
    "events": [],
    "slots": [],
    "models": []
  },
  "Switch": {
    "props": [],
    "events": [],
    "slots": [],
    "models": []
  },
  "Popover": {
    "props": [],
    "events": [],
    "slots": [],
    "models": []
  },
  "PromoModal": {
    "props": [],
    "events": [],
    "slots": [],
    "models": []
  },
  "Slideover": {
    "props": [],
    "events": [],
    "slots": [],
    "models": []
  },
  "Icon": {
    "props": [],
    "events": [],
    "slots": [],
    "models": []
  },
  "Card": {
    "props": [],
    "events": [],
    "slots": [],
    "models": []
  },
  "Modal": {
    "props": [],
    "events": [],
    "slots": [],
    "models": []
  }
}
```
