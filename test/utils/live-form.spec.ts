import { liveIntent, needsOrderReview } from '../../docs/utils/liveIntent'
import { describe, expect, it } from 'vitest'
import { initialLayout, parseLayout, parseLiveReply, revise, samples, serializeLayout } from '../../docs/utils/liveForm'

describe('Play live company layout', () => {
  it('round trips every sample without mutating history', () => {
    let layout = initialLayout()
    for (const sample of samples) {
      const before = serializeLayout(layout)
      const next = revise(layout, sample.ops)
      expect(parseLayout(serializeLayout(next))).toEqual(next)
      expect(serializeLayout(layout)).toBe(before)
      layout = next
    }
    expect(layout.fields.map(f => f.id)).toEqual(['name', 'email', 'phone', 'comment'])
    expect(layout.fields[0]?.required).toBe(true)
    expect(layout.fields[3]?.extra).toBe(true)
    expect(layout).toMatchObject({ list: true, promo: true, filter: true, wide: true })
  })
  it('keeps field settings on move and dependent flags consistent', () => {
    const before = revise(initialLayout(), ['add tax', 'require tax', 'extra tax', 'on filter'])
    const moved = revise(before, ['before tax phone', 'off list'])
    expect(moved.fields[1]).toMatchObject({ id: 'tax', required: true, extra: false })
    expect(moved.filter).toBe(false)
    expect(revise(moved, ['optional tax', 'main tax']).fields[1]?.required).toBe(false)
  })
  it.each(['', '0000-phone00', '0000-name00-name01', '0100-name00', '0000-name00-__proto__00', '0000-name00-<script>00', '1'.repeat(151)])('rejects invalid links %s', (value) => {
    expect(() => parseLayout(value)).toThrow()
  })
  it('rejects unsupported plans atomically', () => {
    const before = initialLayout()
    for (const ops of [[], null, ['add tax', 'remove phone'], ['before email site'], ['after phone phone'], ['require email'], ['on __proto__'], ['add constructor'], ['add tax x'], ['add name'], ['on filter extra'], Array.from({ length: 13 }).fill('off wide'), [{ code: 'bad' }]]) {
      expect(() => revise(before, ops)).toThrow()
      expect(before).toEqual(initialLayout())
    }
  })
})

describe('complete Russian form instructions', () => {
  it.each([
    ['Поставь сайт сразу после телефона', ['after site phone']],
    ['Вставь поле ИНН после названия компании.', ['after tax name']],
    ['Адрес перед названием', ['before address name']],
    ['В карточке сразу за названием мне нужен реквизит ИНН', ['after tax name']],
    ['Хочется видеть адрес электронной почты прямо перед телефоном', ['before email phone']],
    ['Хочу видеть сайт прямо перед адресом', []],
    ['В карточке за названием мне нужен реквизит ИНН без проверки', undefined],
    ['Хочу видеть почту прямо перед телефоном и удали название', []],
    ['Сайт поставь перед названием', ['before site name']],
    ['Добавь почту под телефоном, название сделай обязательным и комментарий спрячь в дополнительные поля', ['after email phone', 'require name', 'extra comment']],
    ['Добавь сайт и сделай сайт обязательным', ['add site', 'require site']],
    ['Сделай панель шире', ['on wide']],
    ['Покажи таблицу с поиском', ['on filter']],
    ['Как добавить ИНН?', []],
    ['Вставь ИНН перед адресом', []],
    ['Добавь сайт и удали комментарий', []],
    ['Вставь ИНН перед телефоном и покрась его', undefined],
    ['Почту ниже телефона?', []],
    ['Можно ли добавить ИНН?', []],
    ['Перемести адрес перед названием', []],
    ['Добавь телефон после названия', []],
    ['Вставь рабочую почту под телефоном?', ['after email phone']],
    ['Не могли бы вы добавить ИНН после названия?', ['after tax name']],
    ['Добавь ИНН, затем покажи список', ['add tax', 'on list']]
  ] as const)('understands %s', (text, expected) => {
    const layout = initialLayout()
    const ops = liveIntent(layout, text)
    expect(ops).toEqual(expected)
    if (ops?.length) expect(() => revise(layout, ops)).not.toThrow()
  })
  it('checks later clauses before falling back to AI', () => {
    const layout = revise(initialLayout(), ['add mobile'])
    expect(liveIntent(layout, 'Хочу кое-что поменять, перемести телефон перед названием')).toEqual([])
  })
  it('never guesses between two phone fields', () => {
    expect(liveIntent(revise(initialLayout(), ['add mobile']), 'Сделай телефон обязательным')).toEqual([])
  })
})

it('validates the complete provider reply before applying any form edits', () => {
  const layout = initialLayout()
  expect(parseLiveReply(layout, '{"ops":["before email phone"]}')).toEqual({ ops: ['before email phone'] })
  expect(parseLiveReply(layout, '{"ops":[]}')).toEqual({ ops: [] })
  for (const raw of [null, 'x'.repeat(1501), '{', '{"ops":null}', '{"ops":[],"code":"x"}']) {
    expect(parseLiveReply(layout, raw)).toEqual({ error: 'format' })
  }
  for (const ops of [['add tax after name'], ['after tax tax'], ['add site', 'before email mobile']]) {
    expect(parseLiveReply(layout, JSON.stringify({ ops }))).toEqual({ error: 'operations' })
  }
  expect(layout).toEqual(initialLayout())
})

it('converts the requested order to one verified edit without dropping hidden or required fields', () => {
  const layout = revise(initialLayout(), ['extra comment', 'require name'])
  const order = (...ids: string[]) => parseLiveReply(layout, JSON.stringify({ order: ids }))
  for (const ids of [['name', 'tax', 'phone'], ['site', 'name', 'phone'], ['phone', 'name'], ['name', 'phone', 'email']]) {
    const parsed = order(...ids)
    expect(parsed.ops).toHaveLength(1)
    const next = revise(layout, parsed.ops)
    expect(next.fields.filter(f => !f.extra).map(f => f.id)).toEqual(ids)
    expect(next.fields.find(f => f.id === 'name')?.required).toBe(true)
    expect(next.fields.find(f => f.id === 'comment')?.extra).toBe(true)
  }
  expect(order('name', 'phone')).toEqual({ ops: [] })
  for (const ids of [['phone'], ['phone', 'tax', 'name'], ['name', 'name'], ['name', 'phone', 'comment'],
    ['name', 'site', 'phone', 'tax'], ['name', 'phone', 'unknown'], ['name', 'phone', '__proto__']]) {
    expect(order(...ids)).toEqual({ error: 'operations' })
  }
  expect(parseLiveReply(initialLayout(), '{"order":["comment","phone","name"]}')).toEqual({ error: 'operations' })
  expect(parseLiveReply(initialLayout(), '{"order":[],"ops":[]}')).toEqual({ error: 'format' })
})

it('guards the direction of field edits independently of a valid operation', () => {
  const base = initialLayout()
  const text = 'Пусть контактный телефон идёт непосредственно за новой рабочей почтой'
  for (const prompt of [text, 'Почту перед телефоном', 'Телефон за новой почтой']) {
    expect(liveIntent(base, prompt)).toEqual(['before email phone'])
    expect(needsOrderReview(base, prompt, ['after email phone'])).toBe(true)
    expect(needsOrderReview(base, prompt, ['before email phone'])).toBe(false)
  }
  expect(liveIntent(base, 'Телефон перед новой почтой')).toEqual(['after email phone'])
  expect(liveIntent(base, 'Название за новым сайтом')).toEqual(['before site name'])
  expect(liveIntent(base, 'Адрес за новым сайтом')).toEqual([])
  expect(liveIntent(base, 'Телефон за почтой')).toEqual([])
  expect(liveIntent(base, 'Не ставь телефон за почтой')).toEqual([])
  expect(liveIntent(base, 'Телефон за телефоном')).toEqual([])
  const existing = revise(base, ['after email phone'])
  expect(liveIntent(existing, 'Телефон за новой почтой')).toEqual([])
  for (const prompt of ['Телефон за почтой', 'Почту перед телефоном']) {
    const ops = liveIntent(existing, prompt)
    expect(revise(existing, ops).fields.map(f => f.id)).toEqual(['name', 'email', 'phone', 'comment'])
  }
  expect(needsOrderReview(base, 'Нужна строка между названием и телефоном', ['after tax phone'])).toBe(true)
  expect(needsOrderReview(base, 'Сначала строка для почты', ['add email'])).toBe(true)
})
