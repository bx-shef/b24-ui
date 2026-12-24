// Synthetic fixtures. Keep the last four out of prompt tuning and demos.
function example(id, title, prompt, required, content, check, hidden, script = '') {
  return {
    id, title, hidden, editLabel: required[1], required: [title, ...required], check,
    prompt: 'Собери экран «' + title + '». ' + prompt + ' Только локальные действия и B24 UI. Сохрани тексты и заголовок.',
    code: `<script setup lang="ts">
import { ref } from 'vue'
const state = ref(false)
${script}
</script>
<template>
  <main class="min-h-screen bg-[#eef2f4] p-6">
    <B24Card class="max-w-2xl mx-auto">
      <h1 class="text-xl font-semibold mb-4">${title}</h1>
      <div class="space-y-4">${content}</div>
    </B24Card>
  </main>
</template>`
  }
}

function toggle(id, title, detail, first, second, before, after) {
  return example(id, title, `Текст «${detail}». Статус «${before}». Кнопка «${first}» меняет статус на «${after}» и становится «${second}». Второе нажатие возвращает исходное состояние.`, [detail, first, before],
    `<p>${detail}</p><p>{{ state ? '${after}' : '${before}' }}</p><B24Button :label="state ? '${second}' : '${first}'" @click="state = !state" />`,
    async ({ click, see, absent }) => {
      await absent(after)
      await click(first)
      await see(after)
      await absent(before)
      await click(second)
      await see(before)
      await absent(after)
      await see(detail)
      await click(first)
      await see(after)
      await absent(before)
    }, `После нажатия покажи статус «${after}», замени подпись действия на «${second}». Следующий клик возвращает исходный статус и подпись.`)
}

function counter(id, title, detail, add, remove) {
  return example(id, title, `«${detail}». Счётчик «Количество 0», кнопки «${add}» и «${remove}» меняют число на единицу. Минимум ноль, при нуле убавление отключено.`, [detail, add, remove, 'Количество 0'],
    `<p>${detail}</p><p>Количество {{ count }}</p><B24Button label="${add}" @click="count++" /><B24Button label="${remove}" :disabled="count === 0" @click="count--" />`,
    async ({ click, see, disabled }) => {
      await disabled(remove)
      await click(add)
      await see('Количество 1')
      await click(add)
      await see('Количество 2')
      await click(remove)
      await see('Количество 1')
      await click(remove)
      await see('Количество 0')
      await disabled(remove)
    }, 'Шаг счётчика — единица. При нуле отключай уменьшение.', 'const count = ref(0)')
}

function note(id, title, detail, placeholder, action) {
  return example(id, title, `Текст «${detail}», поле «${placeholder}», кнопка «${action}» выводит введённую строку под полем и очищает ввод. Кнопка «Очистить» удаляет результат.`, [detail, action, placeholder, 'Очистить'],
    `<p>${detail}</p><B24Input v-model="text" placeholder="${placeholder}" /><B24Button label="${action}" @click="output = text; text = ''" /><B24Button label="Очистить" @click="output = ''" /><p>{{ output }}</p>`,
    async ({ field, click, see, absent }) => {
      await field.fill('Документ 24')
      await absent('Документ 24')
      await click(action)
      await see('Документ 24')
      if (await field.inputValue()) throw new Error('Input retained')
      await click('Очистить')
      await absent('Документ 24')
    }, 'После отправки покажи введённую строку, сбрось ввод. Очистка удаляет результат.', 'const text = ref(\'\')\nconst output = ref(\'\')')
}

export const additional = [
  toggle('calendar', 'Приглашение', 'Планёрка в 10', 'Принять', 'Отказаться', 'Ожидает ответа', 'Участвую'),
  counter('seats', 'Гости', 'Свободная рассадка', 'Добавить гостя', 'Убрать гостя'),
  note('comment', 'Заметки', 'Внутренний комментарий', 'Текст заметки', 'Записать'),
  toggle('record', 'Телефония', 'Входящие вызовы', 'Включить', 'Отключить', 'Запись выключена', 'Запись включена'),
  counter('stock', 'Склад', 'Монитор 27', 'Принять товар', 'Списать товар'),
  note('support', 'Обращение', 'Линия поддержки', 'Вопрос', 'Отправить вопрос'),
  toggle('access', 'Разрешения', 'Группа продаж', 'Разрешить', 'Запретить', 'Доступ закрыт', 'Доступ открыт'),
  note('invite', 'Участники', 'Рабочая группа', 'Имя коллеги', 'Добавить')
]

export const heldOut = [
  counter('print', 'Печать', 'Экземпляры договора', 'Ещё копия', 'Меньше копий'),
  note('route', 'Доставка', 'Маршрут курьера', 'Адрес', 'Назначить'),
  toggle('shift', 'Рабочий день', 'Офис Минск', 'Начать', 'Завершить', 'Смена закрыта', 'Смена открыта'),
  example('pin', 'Лента', 'Карточка «Новости отдела», кнопка «Закрепить», счётчик «Закреплено 0» и поле «Причина». Пока причина пустая, действие отключено. После закрепления покажи причину и «Закреплено 1», очисти ввод. Кнопка «Снять» возвращает исходный вид.', ['Новости отдела', 'Закрепить', 'Закреплено 0', 'Причина'],
    `<p>Новости отдела</p><p>Закреплено {{ state ? 1 : 0 }}</p><B24Input v-model="reason" placeholder="Причина" /><B24Button v-if="!state" label="Закрепить" :disabled="!reason.trim()" @click="saved = reason; reason = ''; state = true" /><template v-else><p>{{ saved }}</p><B24Button label="Снять" @click="state = false; saved = ''" /></template>`,
    async ({ field, disabled, click, see, absent }) => {
      await disabled('Закрепить')
      await field.fill('Годовой отчёт')
      await click('Закрепить')
      await see('Закреплено 1')
      await see('Годовой отчёт')
      if (await field.inputValue()) throw new Error('Reason retained')
      await click('Снять')
      await absent('Годовой отчёт')
      await see('Закреплено 0')
      await disabled('Закрепить')
    }, 'Требуется непустая причина. При закреплении увеличь счётчик, покажи причину, очисти поле. Кнопка «Снять» возвращает исходный вид.', 'const reason = ref(\'\')\nconst saved = ref(\'\')')
]
