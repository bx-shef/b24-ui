// Hand-authored local controls. Only synthetic data, independent of the generator.
const input = '<B24Input v-model="value" placeholder="Название" />'
const save = '<B24Button label="Сохранить" color="air-primary" :disabled="!value.trim()" @click="result = value" /><p v-if="result">Сохранено · {{ result }}</p>'
const rows = 'const rows = [{ Компания: \'Север\', Город: \'Минск\' }, { Компания: \'Маяк\', Город: \'Брест\' }]'
const filter = '<B24Input v-model="value" placeholder="Найти компанию" /><B24Table :data="rows" v-model:global-filter="value" empty="Ничего не найдено" />'

function control(id, title, prompt, required, action, content, script = '', trigger) {
  return {
    id, title, required: [title, ...required], action, trigger,
    prompt: 'Собери ' + prompt + ' Используй B24 UI, только локальные данные и рабочие действия.',
    code: `<script setup lang="ts">
import { ref } from 'vue'
const value = ref('')
const result = ref('')
const open = ref(true)
${script}
</script>
<template>
  <main class="min-h-screen bg-[#eef2f4] p-5">
    <section class="mx-auto max-w-3xl space-y-4 rounded-2xl bg-white p-5 text-[#333]">
      <h1 class="text-xl font-semibold">${title}</h1>
      ${content}
    </section>
  </main>
</template>`
  }
}

export const journeys = [
  control('company', 'Компания', 'карточку «Компания» с полем «Название», меткой «Клиент» и кнопкой «Сохранить». До ввода кнопка недоступна, затем покажи сохранённое название.', ['Клиент', 'Название', 'Сохранить'], 'save',
    `<B24Badge label="Клиент" /><B24FormField label="Название" required>${input}</B24FormField>${save}`),
  control('task', 'Проверить договор', 'задачу «Проверить договор» с исполнителем Анна, сроком «Сегодня» и кнопкой «Завершить». При нажатии покажи статус «Выполнено».', ['Анна', 'Сегодня', 'Завершить'], 'finish',
    '<p>Анна</p><div><B24Badge label="Сегодня" /></div><B24Button v-if="!result" label="Завершить" color="air-primary" @click="result = \'Выполнено\'" /><p v-else>{{ result }}</p>'),
  control('crm', 'Компании', 'список CRM «Компании» с колонками Компания, Город. Север — Минск, Маяк — Брест. Поиск «Найти компанию» фильтрует строки.', ['Компания', 'Город', 'Север', 'Минск', 'Маяк', 'Брест'], 'search', filter, rows),
  control('create', 'Новая сделка', 'форму «Новая сделка» с полем «Название» и полем «Комментарий». Кнопка «Сохранить» недоступна до ввода названия, после нажатия покажи сохранённое название.', ['Название', 'Комментарий', 'Сохранить'], 'save',
    `<B24FormField label="Название" required>${input}</B24FormField><B24FormField label="Комментарий"><B24Textarea placeholder="Комментарий" /></B24FormField>${save}`),
  control('panel', 'Сотрудники', 'правую выдвижную панель «Профиль» с текстом «Анна», «Отдел продаж» и кнопкой «Закрыть». Открывай кнопкой «Профиль» на странице «Сотрудники».', ['Анна', 'Отдел продаж', 'Закрыть'], 'dismiss',
    '<B24Slideover v-model:open="open" side="right" title="Профиль"><B24Button label="Профиль" /><template #body><p>Анна</p><p>Отдел продаж</p></template><template #footer><B24Button label="Закрыть" @click="open = false" /></template></B24Slideover>', '', 'Профиль'),
  control('filter', 'Поиск сделок', 'экран «Поиск сделок». Фильтр «Найти сделку», таблица с колонками Сделка и Статус. Север — Новая, Маяк — Закрыта. При отсутствии совпадений покажи «Ничего не найдено».', ['Сделка', 'Статус', 'Север', 'Новая', 'Маяк', 'Закрыта'], 'filter',
    filter.replace('компанию', 'сделку'), 'const rows = [{ Сделка: \'Север\', Статус: \'Новая\' }, { Сделка: \'Маяк\', Статус: \'Закрыта\' }]'),
  control('confirm', 'Удаление', 'окно «Удалить сделку?» с текстом «Сделка Маяк», кнопками «Удалить» и «Отмена». Обе закрывают окно. Открывай кнопкой «Открыть» на странице «Удаление».', ['Сделка Маяк', 'Удалить', 'Отмена'], 'cancel',
    '<B24Modal v-model:open="open" title="Удалить сделку?"><B24Button label="Открыть" /><template #body>Сделка Маяк</template><template #footer><B24Button label="Удалить" color="air-primary-alert" @click="open = false" /><B24Button label="Отмена" @click="open = false" /></template></B24Modal>', '', 'Открыть'),
  control('chat', 'Обсуждение', 'чат «Обсуждение» с сообщением «Анна · Начинаем», полем «Сообщение» и кнопкой «Отправить». Добавь введённый текст в ленту и очисти ввод.', ['Анна', 'Начинаем', 'Отправить'], 'send',
    '<div role="log"><p>Анна · Начинаем</p><p v-for="(message, index) in messages" :key="index">{{ message }}</p></div><B24Textarea v-model="value" placeholder="Сообщение" /><B24Button label="Отправить" color="air-primary" :disabled="!value.trim()" @click="messages.push(value); value = \'\'" />', 'const messages = ref<string[]>([])')
]

// Exercise the interaction independently of the model's explanation.
export async function checkJourney(frame, journey, fromImage = false) {
  const { action, required } = journey
  const button = name => frame.getByRole('button').and(frame.getByText(name, { exact: true }).or(
    frame.locator('button,[role=button]').filter({ has: frame.getByText(name, { exact: true }) })
  )).last()
  const field = frame.locator('input:not([type=hidden],[type=checkbox]),textarea').first()
  const visible = text => frame.getByText(text).first().waitFor({ timeout: 3000 })
  const hidden = text => frame.getByText(text).first().waitFor({ state: 'hidden', timeout: 3000 })
  const click = name => button(name).click({ timeout: 3000 })
  const scope = journey.panelHeading ? frame.getByRole('dialog') : frame
  const heading = scope.locator('h1,h2,h3,[role=heading],[data-slot=title]').getByText(journey.title, { exact: true }).or(
    scope.locator('h1,h2,h3,[role=heading],[data-slot=title]').filter({ hasText: journey.title })
  ).first()
  const hasTitle = await heading.waitFor({ timeout: 3000 }).then(() => true, (error) => {
    if (error.name !== 'TimeoutError') throw error
    return false
  })
  if (!hasTitle) console.log('Expected heading missing, checking action separately')
  if (action === 'search' || action === 'filter') {
    for (const column of required.slice(1, 3)) {
      await frame.getByRole('columnheader', { name: column, exact: true }).first().waitFor({ timeout: 3000 })
    }
  }
  const missing = await frame.locator('body').evaluate((body, labels) => {
    // eslint-disable-next-line unicorn/prefer-dom-node-text-content -- Exclude hidden labels.
    const text = [body.innerText, ...Array.from(body.querySelectorAll('input,textarea'), el => el.placeholder)].join(' ')
    return labels.filter(label => !text.includes(label))
  }, required.slice(1))
  if (missing.length) throw new Error('Missing: ' + missing.join(', '))
  if (journey.check) {
    const exact = label => frame.getByText(label, { exact: true }).first()
    await journey.check({
      field, click,
      see: label => exact(label).waitFor({ timeout: 3000 }),
      absent: label => exact(label).waitFor({ state: 'hidden', timeout: 3000 }),
      disabled: async (label) => {
        if (!await button(label).isDisabled({ timeout: 3000 })) throw new Error('Expected disabled button')
      }
    })
  } else if (action === 'search' || action === 'filter') {
    await field.fill('Север')
    await hidden('Маяк')
    await visible(action === 'search' ? 'Минск' : 'Новая')
    if (action === 'filter') {
      await field.fill('Эфир')
      await visible('Ничего не найдено')
    }
    await field.fill('')
    await visible('Маяк')
  } else if (action === 'finish') {
    const area = frame.locator('#app')
    const pending = area.getByText(/^(?:В работе|Не выполнено|Новая|Открыта)$/).first()
    const hadPending = await pending.isVisible()
    const completed = area.getByText(/^(?:Выполнено|Завершена|Завершено|Готово)$/).first()
    if (await completed.isVisible()) throw new Error('Status visible before click')
    await click('Завершить')
    try {
      await completed.waitFor({ timeout: 3000 })
    } catch (error) {
      throw new Error('Expected completion status', { cause: error })
    }
    if (hadPending && await pending.isVisible()) throw new Error('Previous status still visible')
    await visible('Анна')
    await visible('Сегодня')
    if (!await frame.getByText('Выполнено', { exact: true }).first().isVisible()) {
      if (!fromImage) throw new Error('Required status text changed')
      console.log('Equivalent status, final label was not visible in reference')
    }
  } else if (action === 'cancel' || action === 'dismiss') {
    const label = action === 'cancel' ? 'Сделка Маяк' : 'Отдел продаж'
    await click(action === 'cancel' ? 'Отмена' : 'Закрыть')
    await hidden(label)
    if (fromImage && !await button(journey.trigger).isVisible()) {
      const trigger = frame.getByRole('button', { name: /^(?:Открыть|Показать)(?: окно| панель)?$/ })
      if (await trigger.count() !== 1) throw new Error('Unknown trigger')
      await trigger.click({ timeout: 3000 })
      console.log('Alternative trigger label')
    } else await click(journey.trigger)
    await visible(label)
    if (action === 'cancel') {
      await click('Удалить')
      await hidden(label)
    }
  } else {
    if (action === 'save' && !await button('Сохранить').isDisabled()) throw new Error('Active before input')
    await field.fill('Орион')
    if (await frame.getByText('Орион').first().isVisible()) throw new Error('Result visible before click')
    await click(action === 'send' ? 'Отправить' : 'Сохранить')
    await visible('Орион')
    if (action === 'send') {
      const send = button('Отправить')
      if (await field.inputValue()) throw new Error('Message still in input')
      await field.fill('   ')
      if (!await send.isDisabled()) throw new Error('Blank message enabled')
      await field.fill('Вторая запись')
      await send.click({ timeout: 3000 })
      await visible('Вторая запись')
      await visible('Орион')
      await visible('Начинаем')
      if (await field.inputValue()) throw new Error('Second message still in input')
      const history = frame.getByRole('log')
      // eslint-disable-next-line unicorn/prefer-dom-node-text-content -- Only visible records count.
      if (await history.count() !== 1 || !/Начинаем[\s\S]*Орион[\s\S]*Вторая запись/.test(await history.innerText())) {
        throw new Error('Missing ordered history')
      }
    }
  }
  if (!hasTitle) throw new Error('Action passed but expected heading missing')
}
