# Оверлеи

Приёмы для модальных окон, боковых панелей, Drawer и командных палитр.

## Знакомство с функцией или результат действия

B24PromoModal доступен с 3.0.0. Перед использованием новых параметров проверьте метаданные установленной версии. Размер задаёт size (sm, md, lg), ориентацию — orientation. На широком экране characterPosition (start, end, top) важнее ориентации. character=false скрывает и слот, animation=false оставляет статичный василёк. В #title повторите смысл обязательного title. В #body поместите доступный текст. Событие after:enter не ждёт анимации знака.

Для короткого сообщения с иллюстрацией используйте `B24PromoModal`. На ширине меньше 768 CSS px и в мобильном приложении Bitrix24 он сам открывает шторку с жестом закрытия.

```vue
<template>
  <B24PromoModal
    title="Отчёт готов"
    :modal="{ overlayBlur: 'on' }"
    :drawer="{ overlayBlur: 'off', handleOnly: true }"
    description="Посмотрите, как изменились продажи за неделю."
    :actions="[{ label: 'Открыть отчёт', color: 'air-primary', onClick: () => navigateTo('/report') }]"
  >
    <B24Button label="Показать результат" />
  </B24PromoModal>
</template>
```

Для обоих режимов задайте `overlay-blur` и `dismissible` на `B24PromoModal`. Настройки в `modal` и `drawer` имеют приоритет для своего режима. Открытием управляет один `v-model:open`. Список доступных полей и примеры смотрите в [настройках окна](https://b24-ui.bx-shef.by/docs/components/promo-modal/#modal-options) и [шторки](https://b24-ui.bx-shef.by/docs/components/promo-modal/#drawer-options).

Кнопка из `actions` вызывает `onClick` и закрывает окно. Для перехвата вызовите `event.preventDefault()` до первого `await` или задайте `closeOnClick: false`. При `:dismissible="false"` событие `@close:prevent` сообщает о попытке закрыть окно через Escape или снаружи. Для своих кнопок используйте `#actions="{ close }"`, для всего текстового блока с кнопками — `#content="{ close }"`. В этих слотах вызовите `close()` сами. Сохраните `title` для доступного имени окна.

По умолчанию появляется василёк. Для другой иллюстрации возьмите промпт из раздела «Примеры» в [документации](https://b24-ui.bx-shef.by/raw/docs/components/promo-modal.md) или через MCP `b24-ui-get-component` с `{"componentName":"PromoModal","sections":["examples"]}`. Подставьте объект и сценарий пользователя. Подключите результат через `<template #character><BrandMark /></template>`. Слот декоративный, поэтому смысл сообщения передайте в тексте.

Для генерации используйте Vue 3, встроенный SVG 240 × 216 и CSS без зависимостей. Ширину задаёт слот (256 или 160 px). Сохраните пропорции 10:9, прозрачный фон и поля от 4%. Анимация длится 3,6 с и проигрывается один раз. При ограничении движения сразу покажите финальный кадр.

## Диалог подтверждения

Для короткого решения используйте B24Modal с confirm. Синее действие слева, отмена справа, на шторке ниже 768 px основное сверху. При удалении или потере доступа задайте `warning: true` внутри confirm. Назовите объект и последствия. Красный градиент окна предупреждает о риске. Основную кнопку оставьте синей, без air-primary-alert. Не передавайте #footer или #content вместе с confirm. Для формы оставьте обычный подвал, для промо с иллюстрацией используйте B24PromoModal.

```vue
<script setup lang="ts">
const isOpen = ref(false)
</script>

<template>
  <B24Modal
    v-model:open="isOpen"
    title="Удалить элемент?"
    description="Восстановить его не получится."
    :confirm="{ label: 'Да, удалить', cancel: 'Отмена', warning: true }"
    @confirm="isOpen = false"
  >
    <B24Button label="Показать пример" />
  </B24Modal>
</template>
```

Для запроса защитите обработчик от повторного запуска, задайте confirm.loading до завершения, закройте окно при успехе. При ошибке оставьте возможность повтора и сообщение с role="alert" в #body. Короткий подзаголовок передайте через confirm.subtitle.

## Предупреждение с выбором

В B24Modal передайте вместо короткого confirm.label массив confirm.actions из 1–3 кнопок с уникальными key и понятными label. По умолчанию первая кнопка синяя, порядок тот же на шторке. Для явного акцента задайте variant (primary, outline, plain) независимо от key. Ключ cancel только закрывает окно. Начальный фокус получает видимая отмена или само окно. Для разных операций используйте confirm и alternative с отдельными @confirm и @alternative. Для каждой операции явно опишите последствия. Не отправляйте запрос из обработчика закрытия.

Для опасного действия сохраните `warning: true`. Если безопаснее выйти, поставьте первым `{ key: 'cancel', label: 'Отмена', variant: 'primary' }`. Если последствия требуют пояснения, добавьте в #risk заголовок, абзацы и семантические ссылки. На время запроса задайте confirm.loading равным ключу операции, в finally верните false. Для повтора оставьте окно открытым и передайте текст в confirm.error. Пример — ModalDecisionExample в документации Modal.

## Подтверждение с иллюстрацией

Чтобы показать условия перед операцией, задайте B24Modal `confirm.layout` равным `'illustrated'` вместе с `confirm.actions`. Декоративный рисунок без интерактивных элементов передайте в #illustration, список условий в #body (B24PageFeature с as="li", icon, title и description внутри ul), примечание в #finePrint. Включайте warning для опасного действия. Открывайте после валидации формы. Сохраняйте черновик при отмене и проверяйте возврат фокуса. Для предложения без подтверждения используйте B24PromoModal.

## Программное подтверждение (useOverlay)

Переиспользуемый приём: в месте вызова не нужно состояние в шаблоне.

```vue [components/ConfirmModal.vue]
<script setup lang="ts">
defineProps<{
  title: string
  description?: string
}>()

const emit = defineEmits<{
  close: [confirmed: boolean]
}>()
</script>

<template>
  <B24Modal
    :title="title"
    :description="description"
    :confirm="{ label: 'Да, удалить', cancel: 'Отмена', warning: true }"
    @confirm="emit('close', true)"
  />
</template>
```

```ts
import { ConfirmModal } from '#components'
const overlay = useOverlay()
const confirm = overlay.create(ConfirmModal)

// Один экземпляр возвращает один результат всем ожидающим вызовам open.
let busy = false
async function deleteItem(item: { name: string }) {
  if (busy) return
  busy = true
  try {
    const instance = confirm.open({
      title: 'Удалить элемент',
      description: `Удалить «${item.name}»?`
    })

    if ((await instance.result) === true) {
      // Здесь дождитесь завершения операции для выбранного элемента.
    }
  } finally {
    busy = false
  }
}
```

## Маркетинговое / промо-окно

Промо-окна и окна повышения тарифа (заканчивается пробный период, предложение тарифа) собираются из существующих компонентов — **не создавайте собственное модальное окно**. Приём такой: скройте стандартную шапку (`title=""`, `description=""`), отключите встроенное закрытие (`:close="false"`) и поместите свою иконку закрытия в тело, а тело разложите адаптивным flex в две колонки (предложение и действия слева, карточка с возможностями справа). `#footer` не нужен: обе кнопки действий стоят в левой колонке. Декоративный фон — явный градиент Tailwind в `b24ui.body`.

```vue
<script setup lang="ts">
import type { NavigationMenuItem } from '@bxshefby/b24ui-nuxt'

const open = ref(false)

const benefits: NavigationMenuItem[] = [
  { label: 'Неограниченно линий', icon: 'i-bx24-main-circle-check' },
  { label: 'AI defect detection on camera streams', icon: 'i-bx24-main-circle-check' }
]
</script>

<template>
  <B24Modal
    v-model:open="open"
    title=""
    description=""
    :close="false"
    scrollable
    :b24ui="{
      content: 'sm:max-w-[788px] bg-[radial-gradient(110.42%_110.42%_at_-10.42%_31.25%,var(--ui-color-design-filled-boost-bg-gradient-1)_0%,var(--ui-color-design-filled-boost-bg-gradient-2)_58.65%,var(--ui-color-design-filled-boost-bg-gradient-3)_100%)]',
      body: 'relative p-6 md:p-8'
    }"
  >
    <B24Button label="Открыть окно акции" color="air-secondary-accent" />

    <template #body>
      <div class="flex flex-col md:flex-row gap-6 min-h-full">
        <div class="flex-1 flex flex-col gap-3 text-white">
          <h2 class="text-2xl font-semibold leading-snug">
            Keep your factory floor moving — your Pro trial ends in 6 days
          </h2>
          <p class="text-white/85">
            Pro unlocks real-time OEE across every line, 90 days of historical
            analytics, AI defect detection on camera streams and predictive
            maintenance alerts. Teams on Pro ship 12% more units per shift on
            average.
          </p>
          <B24Link to="#" class="inline-flex text-white underline">Сравнить тарифы</B24Link>

          <div class="flex flex-wrap items-center gap-2 mt-auto pt-4">
            <B24Button
              label="Перейти на «Профи»"
              color="air-primary"
              size="lg"
              trailing-icon="i-bx24-outline-arrow-right-l"
            />
            <B24ModalDialogClose>
              <B24Button label="Напомнить позже" color="air-tertiary-accent" />
            </B24ModalDialogClose>
          </div>
        </div>

        <div class="md:w-80 shrink-0">
          <B24Card
            variant="tinted-no-accent"
            :b24ui="{ header: 'flex items-center justify-between gap-2', body: 'space-y-4' }"
          >
            <template #header>
              <span class="font-semibold whitespace-nowrap">Аналитика производства · Профи</span>
              <B24Badge label="Рекомендуем" color="air-primary" size="xs" class="shrink-0" />
            </template>

            <div>
              <div class="text-3xl font-semibold leading-none">+12%</div>
              <div class="text-sm text-description mt-1">в среднем прирост выработки после перехода</div>
            </div>

            <div class="space-y-1">
              <B24Progress :model-value="24" :max="30" color="air-primary" size="sm" />
              <div class="text-xs text-description">Пробный период: прошло 24 из 30 дней</div>
            </div>

            <B24NavigationMenu
              orientation="vertical"
              :items="benefits"
              :b24ui="{ link: 'px-2 py-1.5', linkLeadingIcon: 'text-primary' }"
            />
          </B24Card>
        </div>
      </div>
    </template>
  </B24Modal>
</template>
```

Правила:
- **Призыв к действию — `air-primary`** (Bitrix24 отходит от зелёных кнопок).
- **Градиент кладите в `b24ui.content`, а не в `b24ui.body`** — при `scrollable: true` у contentWrapper пропадает `overflow-hidden`, и фон на уровне body выходит за скруглённые углы. Скругление задаёт слот `content` (`rounded-[calc(var(--ui-border-radius-2xl)+2px)]`), поэтому его собственный background-image обрезается естественно, и углы остаются скруглёнными.
- **Используйте фирменные токены градиента boost** для фона — `--ui-color-design-filled-boost-bg-gradient-{1,2,3}` (тот же радиальный градиент, которым закрашена кнопка `air-boost`). CSS-переменные одинаково определены в светлой и тёмной темах, поэтому одного `bg-[radial-gradient(...)]` хватает для обеих — вариант `dark:` не нужен. Не переходите на обычные цвета палитры Tailwind: промо-поверхности должны выглядеть осознанно фирменными.
- **Отключите стандартную иконку закрытия** через `:close="false"` и поместите свою кнопку с иконкой `i-bx24-outline-cross-m` абсолютным позиционированием внутри тела. Размер, как у стандартной кнопки закрытия, даёт `size="md"` и `[--ui-btn-height:24px]` (та же CSS-переменная, которую тема Modal задаёт встроенной кнопке закрытия).
- **Ширина**: немного расширьте окно (`sm:max-w-[788px]`), чтобы две колонки не были тесными; правая карточка имеет `md:w-80`, чтобы строка заголовка не переносилась.
- **Прижмите ряд действий к низу**: сделайте левую колонку `flex flex-col` и дайте ряду кнопок `mt-auto`. Вместе с `md:flex-row` у родителя (он растягивает обе колонки до одной высоты) кнопка оказывается на уровне нижнего края правой карточки.
- **Кнопки действий — в `#body`, а не в `#footer`**: призыв к действию остаётся рядом с текстом предложения, сначала `Upgrade to Pro`, правее — закрывающая окно `Remind me later`.
- **Добавьте `scrollable`**, чтобы длинное предложение и списки возможностей не выходили за экран на малых размерах. Учтите: `scrollable` несовместим с `modal: false` (он опирается на прокручиваемый контейнер оверлея).
- **Для списка преимуществ берите вертикальный `B24NavigationMenu`** и держите список коротким (около 2 пунктов): правая карточка — анонс, а не таблица возможностей.
- **Не кладите заголовок в `title`**: промо-заголовки крупные и свободной формы, внутри `#body` вы управляете типографикой. Добавьте `whitespace-nowrap` заголовку в шапке правой карточки (и `shrink-0` бейджу), чтобы «Pro» не переносилось.
- **Задайте белый текст** в левой колонке (`text-white` на обёртке, `text-white/85` для описания, `text-white underline` для ссылки): градиент boost настолько яркий, что семантические токены текста по умолчанию становятся невидимыми.

## Форма в боковой панели

```vue
<script setup lang="ts">
import * as z from 'zod'

const isOpen = ref(false)

const schema = z.object({
  name: z.string().min(1),
  email: z.email()
})

type Schema = z.output<typeof schema>
const state = reactive<Partial<Schema>>({})

function onSave() {
  // сохранить пользователя
  isOpen.value = false
}
</script>

<template>
  <B24Button label="Добавить пользователя" @click="isOpen = true" />

  <B24Slideover v-model:open="isOpen" title="Добавить пользователя" description="Заполните данные ниже.">
    <template #body>
      <B24Form id="user-form" :schema="schema" :state="state" class="space-y-4" @submit="onSave">
        <B24FormField name="name" label="Имя">
          <B24Input v-model="state.name" />
        </B24FormField>
        <B24FormField name="email" label="E-mail">
          <B24Input v-model="state.email" type="email" />
        </B24FormField>
      </B24Form>
    </template>

    <template #footer="{ close }">
      <B24Button type="submit" form="user-form" label="Сохранить" size="lg" color="air-primary" />
      <B24Button label="Отмена" color="air-tertiary" size="sm" :normal-case="false" @click="close" />
    </template>
  </B24Slideover>
</template>
```

## Командная палитра

```vue
<script setup lang="ts">

const isOpen = ref(false)

defineShortcuts({
  meta_k: () => { isOpen.value = true }
})

const groups = [{
  id: 'actions',
  label: 'Действия',
  items: [
    { label: 'Новый файл', icon: 'i-bx24-main-document-plus', kbds: ['meta', 'n'], onSelect: () => newFile() },
    { label: 'Новая папка', icon: 'i-bx24-outline-folder-plus', onSelect: () => newFolder() }
  ]
}, {
  id: 'navigation',
  label: 'Навигация',
  items: [
    { label: 'Рабочий стол', icon:'i-bx24-outline-home', to: '/dashboard' },
    { label: 'Настройки', icon: 'i-bx24-outline-settings', to: '/settings' }
  ]
}]
</script>

<template>
  <B24Button label="Поиск…" icon="i-bx24-outline-search" color="air-tertiary" @click="isOpen = true" />

  <B24Modal v-model:open="isOpen">
    <template #content>
      <B24CommandPalette :groups="groups" placeholder="Введите команду или запрос…" close @update:open="isOpen = $event" />
    </template>
  </B24Modal>
</template>
```

## Drawer (нижняя шторка)

```vue
<script setup lang="ts">

const isOpen = ref(false)
</script>

<template>
  <B24Button label="Параметры" @click="isOpen = true" />

  <B24Drawer v-model:open="isOpen" title="Параметры">
    <template #body>
      <div class="space-y-2 p-4">
        <B24Button label="Поделиться" icon="i-bx24-outline-share" block color="air-tertiary" />
        <B24Button label="Экспорт" icon="i-bx24-outline-download" block color="air-tertiary" />
        <B24Separator />
        <B24Button label="Удалить" icon="i-bx24-outline-trashcan" block color="air-primary-alert" />
      </div>
    </template>
  </B24Drawer>
</template>
```

## Информационный поповер (краткие сведения о сущности)

Показывает краткую сводку о сущности CRM (компания, сделка, контакт, лид) при наведении или нажатии на её название — без перехода со страницы. Собирается целиком из стандартных компонентов: `B24Popover`, `B24Avatar`, `B24Button`, `B24Separator`, `B24DescriptionList` и `B24Link`. Своего CSS нет, кроме акцентного цвета аватара.

`mode="hover"` — для сводок только для чтения (чаще всего в списках и лентах), `mode="click"` — когда в поповере есть ссылки, с которыми пользователь должен взаимодействовать.

```vue
<script setup lang="ts">
import type { DescriptionListItem } from '@bxshefby/b24ui-nuxt'

const items = [
  { label: 'Менеджер аккаунта', description: 'Ответственный (пример)', slot: 'owner' as const },
  { label: 'Создано', description: '6 окт. 2024, 08:37' },
  { label: 'Сегмент', description: 'Корпоративный' }
] satisfies DescriptionListItem[]
</script>

<template>
  <B24Popover mode="hover" :content="{ side: 'bottom', sideOffset: 8 }" :b24ui="{ content: 'p-0' }">
    <B24Link is-action>ООО «Мебельный двор»</B24Link>

    <template #content>
      <div class="w-65 p-6 flex flex-col gap-4.5">
        <div class="flex items-center gap-3">
          <B24Avatar
            size="lg"
            icon="i-bx24-common-b24-user-group"
            :b24ui="{
              root: 'bg-(--ui-color-design-filled-alert-bg)',
              icon: 'text-(--ui-color-design-filled-alert-content)'
            }"
          />
          <div class="min-w-0">
            <div class="text-label font-(--ui-font-weight-semi-bold) truncate">ООО «Мебельный двор»</div>
            <div class="text-sm text-description truncate">12 контактов</div>
          </div>
        </div>

        <B24Button block size="sm" color="air-secondary-accent-2" label="Открыть аккаунт" />

        <B24Separator />

        <B24DescriptionList
          size="sm"
          :items="items"
          :b24ui="{
            container: 'mt-0 sm:grid-cols-1',
            labelWrapper: 'border-t-0 sm:border-t-0 py-0 sm:py-0',
            descriptionWrapper: 'sm:border-t-0 py-0 pb-2.5 sm:py-0 sm:pb-2.5 last:pb-0 sm:last:pb-0'
          }"
        >
          <template #description="{ item }">
            <B24Link v-if="item.slot === 'owner'">{{ item.description }}</B24Link>
            <template v-else>{{ item.description }}</template>
          </template>
        </B24DescriptionList>
      </div>
    </template>
  </B24Popover>
</template>
```

Замечания по раскладке:

- Отступы содержимого поповера сброшены через `:b24ui="{ content: 'p-0' }"`, поэтому интервалами управляет внутренний `flex flex-col gap-4.5` (с `p-6`) — в примере не нужно переопределять границы шапки.
- Аватар перекрашен через свой слот `:b24ui` с дизайн-токенами (`--ui-color-design-filled-alert-*`): замените их на токены `success`, `warning` или `copilot` под тип сущности.
- Фиксированная ширина `w-65` сохраняет карточку компактной на любой контрольной точке. Заголовок и подпись используют `truncate` и `min-w-0`, чтобы длинные названия сущностей не ломали раскладку.
- `B24DescriptionList` по умолчанию с `sm:` переходит на сетку из двух колонок и рисует верхнюю границу перед каждым элементом. В узком поповере оба поведения мешают чтению, поэтому раскладка зафиксирована в одну колонку, а все правила `border-t` обнулены через пропс `b24ui`. Отступ `mt` контейнера убран (`mt-0`): промежуток под разделителем уже даёт родительский `gap-4.5`. У обёрток подписей (`<dt>`) нет вертикальных отступов (`py-0`), у обёрток описаний (`<dd>`) только `pb-2.5` — подпись вплотную к значению, а между строками остаётся одно «дыхание» в 2,5 единицы. У самого последнего `<dd>` этот отступ снова обнулён (`last:pb-0 sm:last:pb-0`), чтобы под последним значением в поповере не было лишнего промежутка.
- Слот `#owner` заменил бы всю пару `<dt>/<dd>` (и подпись «Account manager» пропала бы). Если пометить элемент владельца `slot: 'owner' as const` и переопределить общий слот `#description` с `v-if="item.slot === 'owner'"`, подпись отрисуется как обычно, а заменится только значение — на `B24Link`. Связка `as const` и `satisfies DescriptionListItem[]` позволяет сузить `item.slot` до литерала `'owner'` внутри шаблона.

## Виджет статистики (сводка KPI)

Компактный виджет дашборда с несколькими метриками и одной выделенной строкой KPI внизу. Собран только из стандартных компонентов: `B24Card` (принудительно в контексте `edge-dark` с фиолетовым радиальным градиентом в корневом слоте), `B24Button` (`air-secondary-accent`), `B24Tooltip` и небольшая CSS-сетка для строк. Выделенная строка использует глобальную утилиту `.style-filled-boost`, поэтому её поверхность задаёт набор токенов boost (градиент фона, обводка, цвет содержимого).

Его можно поместить в любой поповер (содержимое `B24Popover`), в модальное окно (тело `B24Modal` — уберите оформление окна через `:b24ui="{ content: 'sm:max-w-md bg-transparent shadow-none border-0', body: 'p-0' }"` и `:close="false"`) или вывести прямо на панели дашборда: виджет самодостаточен.

```vue
<script setup lang="ts">

const rows = [
  { label: 'Сделки в работе', count: 10, amount: '$46,500' },
  { label: 'Выигранные сделки', count: 1, amount: '$10,000' }
]

const highlight = {
  label: 'Конверсия',
  count: '10%',
  amount: '17.7%',
  info: 'Today vs. last 30 days'
}
</script>

<template>
  <B24Card
    variant="filled-copilot"
    class="max-w-md"
    :b24ui="{
      root: 'edge-dark rounded-2xl bg-[radial-gradient(110.42%_110.42%_at_-10.42%_31.25%,var(--ui-color-copilot-bg-content-3)_0%,var(--ui-color-copilot-bg-content-2)_58.65%,var(--ui-color-copilot-bg-content-1)_100%)]'
    }"
  >
    <template #header>
      <div class="flex items-start justify-between gap-4">
        <div class="min-w-0">
          <div class="text-(length:--ui-font-size-2xl)/[normal] font-(--ui-font-weight-semi-bold)">Динамика повторных продаж</div>
          <div class="text-(length:--ui-font-size-md) opacity-90">Создано сделок: 10</div>
          <div class="text-(length:--ui-font-size-md) opacity-90">Сегодня: 10 сделок</div>
        </div>

        <B24Button rounded color="air-secondary-accent" label="Последние 30 дней" trailing-icon="i-bx24-outline-repeat" />
      </div>
    </template>

    <div class="flex flex-col gap-2">
      <div class="grid grid-cols-[1fr_auto_auto] gap-x-6 px-3 py-1 text-(length:--ui-font-size-sm) opacity-80">
        <span />
        <span class="text-end min-w-20">Количество</span>
        <span class="text-end min-w-24">Сумма</span>
      </div>

      <div
        v-for="row in rows"
        :key="row.label"
        class="grid grid-cols-[1fr_auto_auto] gap-x-6 items-center px-3 py-3 rounded-xl bg-white/5"
      >
        <span class="font-(--ui-font-weight-medium)">{{ row.label }}</span>
        <span class="text-end min-w-20">{{ row.count }}</span>
        <span class="text-end min-w-24">{{ row.amount }}</span>
      </div>

      <div class="style-filled-boost grid grid-cols-[1fr_auto_auto] gap-x-6 items-center px-3 py-3 rounded-xl text-(--ui-color-design-filled-boost-content)">
        <span class="font-(--ui-font-weight-medium) inline-flex items-center gap-1">
          {{ highlight.label }}
          <B24Tooltip :text="highlight.info">
            <B24Icon name="i-bx24-main-info-1" class="size-4 opacity-80" />
          </B24Tooltip>
        </span>
        <span class="text-end min-w-20">{{ highlight.count }}</span>
        <span class="text-end min-w-24 font-(--ui-font-weight-semi-bold)">{{ highlight.amount }}</span>
      </div>
    </div>

    <template #footer>
      <div class="flex items-center justify-between gap-4">
        <B24Button color="air-secondary-accent" icon="i-bx24-outline-settings" label="Настроить" />
        <B24Button color="air-secondary-accent" icon="i-bx24-outline-feedback" label="Обратная связь" />
      </div>
    </template>
  </B24Card>
</template>
```

Замечания по раскладке:

- Карточка закреплена за `edge-dark` в корневом слоте, поэтому токены `--ui-color-copilot-bg-content-*` всегда принимают фиолетовые значения тёмной темы, даже если страница вокруг отрисована в светлой. Без `edge-dark` эти токены не определены, и градиент сбрасывается в `unset`.
- Радиальный градиент в `b24ui.root` имеет ту же геометрию `110.42% 110.42% at -10.42% 31.25%`, что и градиент boost в остальной дизайн-системе, только с фиолетовыми опорными цветами `copilot-bg-content-{3,2,1}` (от светлого к тёмному от верхнего левого угла). Чтобы перекрасить поверхность, не меняя геометрию, подставьте `--ui-color-design-filled-warning-bg-gradient-*` или другую тройку.
- Выделенная строка KPI использует глобальную утилиту `.style-filled-boost` из `008_ui_global.css`. Класс подключает градиент фона boost (оранжевый, розовый, фиолетовый), обводку boost и CSS-переменные цвета содержимого boost (текст и иконки). Явно добавьте `text-(--ui-color-design-filled-boost-content)`, чтобы текст строки получил цвет содержимого boost: класс `.style-filled-boost` лишь объявляет переменную и `color` не применяет.
- Невыделенные строки лежат на `bg-white/5` — полупрозрачной подложке поверх градиента. Строки остаются читаемыми, а новые токены вводить не нужно.
- Шаблон сетки `1fr_auto_auto` оставляет подпись метрики гибкой, а две числовые колонки выровнены по концу и пропорциональны: `text-end`, а не `text-right`, поэтому цифры следуют направлению чтения и при RTL оказываются слева. Если строк больше четырёх, подумайте о `B24Table`: этот приём для компактных сводок, а не для списков данных.
- Кнопка-«таблетка» в шапке и две кнопки в подвале используют `color="air-secondary-accent"` — единую полупрозрачную поверхность действий на фиолетовом фоне. Скруглённый силуэт кнопке даёт `rounded`; для `:trailing-icon` берите иконку, подходящую по смыслу (`i-bx24-outline-repeat`, `i-bx24-main-calendar-1`, `i-bx24-main-flipchart`).
