// Run from the repository root. The local endpoint is an OpenAI-compatible
// model on loopback. Only synthetic layouts and prompts leave this process.
import { setTimeout as pause } from 'node:timers/promises'
import { createJiti } from 'jiti'

const load = createJiti(import.meta.url)
const { initialLayout, liveCorrection, liveInstructions, parseLiveReply, revise, serializeLayout } = load('../docs/utils/liveForm.ts')
const { liveIntent } = load('../docs/utils/liveIntent.ts')
const cases = [
  ['Сразу вслед за названием компании нужна строка для сайта', 'after site name'],
  ['Помести рабочую почту между названием и телефоном', 'before email phone'],
  ['Первым хочу видеть поле ИНН', 'before tax name'],
  ['Хочу завершить карточку полем для адреса', 'add address'],
  ['Телефон должен идти ниже комментария', 'after phone comment'],
  ['Комментарий нужен в самом начале формы', 'before comment name'],
  ['Вставим контактное лицо непосредственно перед комментарием', 'before contact comment'],
  ['Заполнение телефона обязательно при сохранении', 'require phone'],
  ['Разреши сохранить пустое название компании', 'optional name', 'require name'],
  ['Обязательным хочу видеть только комментарий', 'require comment'],
  ['Переложи телефон в секцию дополнительных полей', 'extra phone'],
  ['Снова показывай комментарий среди главных полей', 'main comment', 'extra comment'],
  ['Слева нужен перечень компаний', 'on list'],
  ['Хочу искать компанию по названию в списке', 'on filter'],
  ['Оставь список, но скрой строку поиска', 'off filter', 'on filter'],
  ['Мне достаточно одной формы, спрячь перечень компаний', 'off list', 'on list'],
  ['Панели компании нужно больше ширины', 'on wide'],
  ['Верни исходную ширину панели компании', 'off wide', 'on wide'],
  ['При успешном сохранении нужно промоокно', 'on promo'],
  ['Отключим показ промоокна после сохранения', 'off promo', 'on promo']
]
const mode = process.argv[2]
if (!['site', 'local', 'check'].includes(mode)) throw new Error('Expected site, local or check')
for (const [prompt, , setup] of cases) {
  if (liveIntent(setup ? revise(initialLayout(), [setup]) : initialLayout(), prompt) !== undefined) throw new Error('Rule matched ' + prompt)
}
for (let round = 1; mode !== 'check' && round <= 3; round++) {
  for (const [index, [prompt, expected, setup]] of cases.entries()) {
    const layout = setup ? revise(initialLayout(), [setup]) : initialLayout()
    const mainOrder = layout.fields.filter(f => !f.extra).map(f => f.id)
    const site = mode === 'site'
    const body = site
      ? { liveForm: serializeLayout(layout), prompt }
      : {
          model: 'local', messages: [{ role: 'system', content: liveInstructions }, { role: 'user', content: JSON.stringify({ mainOrder, layout, prompt }) }],
          response_format: { type: 'json_object' }, max_tokens: 4096
        }
    let ok = false, retried = false, valid = false, status = 0, ms = 0
    let failure, start
    try {
      for (let attempt = 0; attempt < 2; attempt++) {
        let response
        for (let wait = 0; wait < 5; wait++) {
          start = Date.now()
          response = await fetch(site ? 'https://b24-ui.bx-shef.by/api/ai/play' : 'http://127.0.0.1:8789/v1/chat/completions', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), redirect: 'error', signal: AbortSignal.timeout(Math.max(1, 30000 - ms))
          })
          if (response.status !== 429 || wait === 4) break
          await pause((Number(response.headers.get('retry-after')) || 600) * 1000 + 1000)
        }
        status = response.status
        if (!response.ok) {
          ms += Date.now() - start
          break
        }
        const raw = await response.json()
        ms += Date.now() - start
        start = undefined
        if (site && raw.source !== 'model') throw new Error('Unexpected rule')
        const { ops, error } = site ? raw : parseLiveReply(layout, raw.choices[0].message.content)
        retried = site ? !!raw.retried : !!attempt
        if (!site && !attempt && error) {
          retried = true
          body.messages.push({ role: 'user', content: liveCorrection(error) })
          continue
        }
        valid = Array.isArray(ops)
        if (ops?.length) ok = serializeLayout(revise(layout, ops)) === serializeLayout(revise(layout, [expected]))
        break
      }
    } catch (error) {
      if (error.message === 'Unexpected rule') throw error
      failure = error.name
      if (start !== undefined) ms += Date.now() - start
      status = 0
    }
    console.log(JSON.stringify({ mode, round, index, ok, valid, retried, status, ms, failure }))
  }
}
