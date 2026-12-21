// node --use-env-proxy tools/play-live-eval.mjs
// Reviewed synthetic prompts only. Do not pass expected operations to the AI.
import { setTimeout as pause } from 'node:timers/promises'
import { createJiti } from 'jiti'

const { initialLayout, revise, serializeLayout } = createJiti(import.meta.url)('../docs/utils/liveForm.ts')
const cases = [
  ['Вставь рабочую почту под телефоном', ['after email phone']],
  ['Поставь рабочую почту перед телефоном', ['before email phone'], ['add email']],
  ['Название должно быть обязательным', ['require name']],
  ['Убери обязательность названия', ['optional name'], ['require name']],
  ['Перенеси комментарий в дополнительные поля', ['extra comment']],
  ['Верни комментарий в основные поля', ['main comment'], ['extra comment']],
  ['ИНН поставь после названия', ['after tax name']],
  ['Добавь сайт в конец', ['add site']],
  ['Покажи таблицу компаний', ['on list']],
  ['Включи фильтр по компаниям', ['on filter']],
  ['Выключи только фильтр', ['off filter'], ['on filter']],
  ['Спрячь список компаний', ['off list'], ['on list']],
  ['Сделай панель шире', ['on wide']],
  ['Сузь панель', ['off wide'], ['on wide']],
  ['После сохранения показывай промо', ['on promo']],
  ['Отключи промо', ['off promo'], ['on promo']],
  ['Поставь адрес перед названием', ['before address name']],
  ['Вставь контактное лицо сразу после телефона', ['after contact phone']],
  ['Добавь мобильный телефон в конец', ['add mobile']],
  ['Добавь рабочую почту под телефоном, название сделай обязательным, комментарий спрячь в дополнительные поля', ['after email phone', 'require name', 'extra comment']]
]
const negative = [
  ['Как добавить почту?', []],
  ['Сделай телефон обязательным', [], ['add mobile']],
  ['Добавь адрес и удали телефон', []]
]
// Separate the two known position regressions from the blind provider set.
const positions = [
  ['В карточке сразу за названием мне нужен реквизит ИНН', ['after tax name']],
  ['Хочется видеть адрес электронной почты прямо перед телефоном', ['before email phone']]
]
const freeForm = [
  ['Между названием и телефоном хочу видеть ИНН', ['after tax name']],
  ['Пусть контактный телефон идёт непосредственно за новой рабочей почтой', ['before email phone']],
  ['При сохранении компании всегда требуй заполнения названия', ['require name']],
  ['Комментарий редко нужен, пусть будет в сворачиваемой дополнительной группе', ['extra comment']],
  ['Дай побольше места по ширине для панели', ['on wide']]
]
const limit = Number(process.env.PLAY_POST_LIMIT ?? 76)
if (!Number.isInteger(limit) || limit < 1 || limit > 76) throw new Error('PLAY_POST_LIMIT must be 1..76')
let posts = 0
for (let round = 1; round <= 3; round++) {
  for (const [index, [prompt, expected, setup]] of (round === 3 ? [...cases, ...negative, ...positions, ...freeForm] : cases).entries()) {
    const layout = setup ? revise(initialLayout(), setup) : initialLayout()
    const liveForm = serializeLayout(layout)
    let response
    let start
    do {
      if (posts >= limit) throw new Error('Play POST budget exhausted')
      posts++
      start = Date.now()
      response = await fetch('https://b24-ui.bx-shef.by/api/ai/play', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, redirect: 'error',
        body: JSON.stringify({ prompt, liveForm }), signal: AbortSignal.timeout(45000)
      })
      if (response.status === 429) {
        if (posts >= limit) throw new Error('Play POST budget exhausted')
        const wait = Number(response.headers.get('retry-after'))
        const seconds = Number.isSafeInteger(wait) && wait > 0 && wait <= 86400 ? wait : 600
        console.error('Retry after', seconds)
        await pause((seconds + 1) * 1000)
      }
    } while (response.status === 429)
    let ok = false
    let source, retried
    if (response.ok) {
      const result = await response.json()
      const { ops } = result
      source = result.source
      retried = result.retried
      if (!expected.length) ok = Array.isArray(ops) && ops.length === 0
      else if (ops?.length) ok = serializeLayout(revise(layout, ops)) === serializeLayout(revise(layout, expected))
    }
    const suite = index < cases.length ? 'edit' : index < cases.length + negative.length ? 'negative' : index < cases.length + negative.length + positions.length ? 'position' : 'free'
    // Preserve the historical score while reporting a correct rules result separately.
    const layoutOk = ok
    const sourceOk = suite !== 'free' || source === 'model'
    ok = layoutOk && sourceOk
    console.log(JSON.stringify({ round, index, suite, posts, ok, layoutOk, sourceOk, source, retried, status: response.status, ms: Date.now() - start }))
  }
}
