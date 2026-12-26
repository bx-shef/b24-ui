export function confirmationKind(prompt: string) {
  const subject = prompt.split(/подтверждени|подтвердить|предупреждени|confirm(?:ation)?\b/i)[0]!
  if (/(?:^|\s)(?:форм|таблиц|страниц|список|карточк|экран|панель|кнопк|табло|тост|уведомлен|alert|списка|dashboard|form\b|page\b|table\b)/i.test(subject)) return
  if (/promo|промо|маркетинг|не (?:нужно |нужна |нужен )?подтвержд/i.test(prompt)
    || !/подтверждени|подтвердить|предупреждени|confirm(?:ation)?\b/i.test(prompt)) return
  if (/альтернатив|три (?:действ|кноп)|вариант[аы]? действ|блок(?:ом)? риск|#risk|без копии/i.test(prompt)) return 'decision'
  if (/иллюстр|PageFeature|спис(?:ок|ком) услов|рисунк|картинк/i.test(prompt)) return 'illustrated'
  return 'compact'
}

type Kind = NonNullable<ReturnType<typeof confirmationKind>>
export function confirmationHint(kind: Kind) {
  return 'Верни только JSON с текстами B24Modal. Вариант ' + kind
    + '. Операция локальная. Никакого кода, разметки, кавычек внутри строк или Markdown. До 150 символов в каждом поле. '
    + '{"title":"Короткий вопрос","description":"Последствие","label":"Основное действие","trigger":"Открыть подтверждение"'
    + (kind === 'decision' ? ',"alternative":"Второе действие","risk":"Риск выбора"' : kind === 'illustrated' ? ',"first":"Первое условие","second":"Второе условие"' : '') + '}'
}

// The model supplies plain copy only. Events, state and the cancel action
// belong to the application. Reuse the same grammar for isolated replay.
export function confirmationSource(kind: Kind, fields: Record<string, unknown>, warning: boolean) {
  function field(key: string) {
    const value = fields?.[key]
    if (typeof value !== 'string' || !value.trim() || value.length > 150 || /["'<>&{}\\\r\n`]/.test(value)) throw new Error('Нужно простое текстовое поле ' + key)
    return value.trim()
  }
  const decision = kind === 'decision'
  const illustrated = kind === 'illustrated'
  const label = field('label')
  const alternative = decision ? field('alternative') : ''
  if (/^отмена$/i.test(label) || (decision && (/^отмена$/i.test(alternative) || alternative === label))) throw new Error('Действия должны различаться')
  const options = kind === 'compact'
    ? `warning: ${warning}, label: '${label}', cancel: 'Отмена'`
    : 'warning: ' + warning + (illustrated ? ', layout: \'illustrated\'' : '')
      + ', actions: [{ key: \'confirm\', label: \'' + label + '\' }, '
      + (decision ? '{ key: \'alternative\', label: \'' + alternative + '\' }, ' : '')
      + '{ key: \'cancel\', label: \'Отмена\' }]'
  const content = illustrated
    ? `
    <template #illustration>
      <B24Icon name="i-bx24-outline-folder" class="size-14 text-(--ui-color-accent-main-primary)" />
    </template>
    <template #body>
      <ul role="list" class="grid gap-3">
        <li><B24PageFeature title="${field('first')}" /></li>
        <li><B24PageFeature title="${field('second')}" /></li>
      </ul>
    </template>`
    : decision ? '\n    <template #risk>' + field('risk') + '</template>' : ''
  return `<script setup lang="ts">
import { ref } from 'vue'
const open = ref(false)
const result = ref('')
function finish(message: string) {
  result.value = message
  open.value = false
}
</script>

<template>
  <B24Modal
    v-model:open="open"
    title="${field('title')}"
    description="${field('description')}"
    :confirm="{ ${options} }"
    @confirm="finish('Подтверждено')"${decision ? '\n    @alternative="finish(\'Выбрана альтернатива\')"' : ''}
  >
    <B24Button label="${field('trigger')}" @click="result = ''" />${content}
  </B24Modal>
  <p role="status">{{ result }}</p>
</template>`
}
