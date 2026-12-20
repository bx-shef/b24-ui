import type { Key, Layout } from './liveForm'

// Only whole clauses. Unknown wording goes to the model as one request.
// Never take a recognised fragment out of a longer unsupported command.
const fields: [Key, RegExp][] = [
  ['name', /^названи(?:[еяю]|ем)(?: компании)?$/],
  ['phone', /^(?:контактн(?:ый|ого|ым) )?телефон(?:а|ом|у)?$/],
  ['mobile', /^мобильн(?:ый|ого|ым) телефон(?:а|ом)?$/],
  ['email', /^адрес электронной почты$|^(?:(?:рабочую|рабочая|рабочей|электронную|электронная|электронной) )?почт(?:[уаые]|ой)$|^e-?mail$/],
  ['tax', /^инн$/],
  ['site', /^сайт(?:а|ом)?$/],
  ['contact', /^контактн(?:ое|ого|ым) лиц[оа]м?$/],
  ['address', /^адрес(?:а|ом)?$/],
  ['comment', /^комментари(?:[йяю]|ем)$/]
]

function field(text: string) {
  return fields.find(([, pattern]) => pattern.test(text.replace(/^(?:поле|реквизит) /, '')))?.[0]
}

// In “A follows a new B” the existing A is the anchor. Reversing
// the operation lets us insert B without inventing a missing anchor.
function relation(text: string, known: Set<string>) {
  const match = text.match(/^(?:пусть )?(.+?) (?:(?:идет|стоит|следует) )?(?:(?:сразу|непосредственно) )?(за|перед) (.+)$/)
  if (!match) return
  const left = field(match[1]!)
  const right = field(match[3]!.replace(/^нов(?:ой|ым) /, ''))
  if (!left || !right) return
  const after = match[2] === 'за'
  if (/^нов(?:ой|ым) /.test(match[3]!)) {
    if (!known.has(left) || known.has(right)) return ''
    return [after ? 'before' : 'after', right, left].join(' ')
  }
  return [after ? 'after' : 'before', left, right].join(' ')
}

function clause(text: string) {
  // Both anchor-first and field-first requests must match in full.
  const anchorFirst = text.match(/^(?:в карточке )?(?:сразу )?(за|после|перед) (.+?) (?:мне )?нуж(?:ен|на|но) (.+)$/)
  if (anchorFirst) {
    const target = field(anchorFirst[3]!)
    const anchor = field(anchorFirst[2]!)
    if (target && anchor) return [anchorFirst[1] === 'перед' ? 'before' : 'after', target, anchor].join(' ')
  }
  const position = text.replace(/^(?:хочется|хочу) видеть /, '').match(/^(?:(?:добавь|вставь|поставь|помести|перенеси|перемести) )?(.+?) (?:(?:сразу|прямо) )?(после|перед|под|над|выше|ниже) (.+)$/)
  if (position) {
    const target = field(position[1]!)
    const anchor = field(position[3]!)
    const action = ['после', 'под', 'ниже'].includes(position[2]!) ? 'after' : 'before'
    if (target && anchor) return [action, target, anchor].join(' ')
  }
  const rules: [RegExp, string][] = [
    [/^(?:добавь|вставь) (.+?)(?: в конец)?$/, 'add'],
    [/^(?:сделай )?(.+?) (?:должно быть |сделай )?обязательн(?:ым|ой|ое)$/, 'require'],
    [/^(?:сделай )?(.+?) (?:сделай )?необязательн(?:ым|ой|ое)$/, 'optional'],
    [/^(?:убери|сними) обязательность (.+)$/, 'optional'],
    [/^(?:перенеси |спрячь |убери )?(.+?) (?:спрячь |перенеси )?в дополнительные(?: поля)?$/, 'extra'],
    [/^(?:верни|перенеси) (.+?) в основные(?: поля)?$/, 'main']
  ]
  for (const [pattern, action] of rules) {
    const match = pattern.exec(text)
    const id = match && field(match[1]!)
    if (id) return action + ' ' + id
  }
  if (/^(?:включи|покажи|добавь) (?:фильтр|поиск)(?: по компаниям)?$/.test(text)) return 'on filter'
  if (/^(?:отключи|выключи|скрой|спрячь) (?:только )?(?:поиск|фильтр)$/.test(text)) return 'off filter'
  if (/^(?:покажи|добавь|открой) (?:список|таблицу)(?: компаний)?(?: с (?:поиском|фильтром))?$/.test(text)) return text.includes(' с ') ? 'on filter' : 'on list'
  if (/^(?:спрячь|скрой|убери) (?:список|таблицу)(?: компаний)?$/.test(text)) return 'off list'
  if (/^(?:расширь панель|сделай панель шире)$/.test(text)) return 'on wide'
  if (/^(?:сузь панель|сделай панель уже)$/.test(text)) return 'off wide'
  if (/^(?:после сохранения )?(?:покажи|показывай|включи|добавь) промо(?: после сохранения)?$/.test(text)) return 'on promo'
  if (/^(?:отключи|выключи|убери) промо$/.test(text)) return 'off promo'
}

// undefined means free-form language, [] means no safe edit.
export function liveIntent(layout: Layout, prompt: string): string[] | undefined {
  const raw = prompt.toLowerCase().replaceAll('ё', 'е').trim().replace(/\s+/g, ' ').replace(/[.!]+$/, '')
  const text = raw
    .replace(/^(?:не могли бы вы|можешь|можете) (?:пожалуйста )?добавить /, 'добавь ')
    .replace(/^(?:не могли бы вы|можешь|можете) перенести /, 'перенеси ')
    .replace(/^(добавь|вставь|поставь|помести|перенеси|перемести) (.+)\?$/, '$1 $2')
  if (text.includes('?') || /^(?:как |почему |зачем |что |не )|(?:^|[ ,])(?:удали|удалить|удаляй|не) /.test(text)) return []
  const result: string[] = []
  const known = new Set<string>(layout.fields.map(f => f.id))
  let freeForm = false
  for (const part of text.split(/, ?(?:(?:и|затем|потом) )?| и | затем | потом /)) {
    if (known.has('phone') && known.has('mobile') && /телефон/.test(part) && !/мобильн/.test(part)) return []
    const normalized = part.replace(/^(.+?) (поставь|помести|перенеси|перемести|добавь|вставь) ((?:сразу )?(?:после|перед|под|над|выше|ниже) .+)$/, '$2 $1 $3')
    const op = relation(normalized, known) ?? clause(normalized)
    if (op === '') return []
    if (!op) {
      freeForm = true
      continue
    }
    const [action, id, anchor] = op.split(' ')
    if (anchor && (!known.has(anchor) || id === anchor)) return []
    if (anchor && /^(?:перенеси|перемести) /.test(normalized) && !known.has(id!)) return []
    if ((action === 'add' || (anchor && /^(?:добавь|вставь) /.test(normalized))) && known.has(id!)) return []
    if (['require', 'optional', 'extra', 'main'].includes(action!) && !known.has(id!)) return []
    if (action === 'add' || anchor) known.add(id!)
    result.push(op)
  }
  if (freeForm) return undefined
  return result.length > 12 ? [] : result
}

// Also verify at the point of application. A valid provider operation can
// have the opposite meaning. Unknown positions require a visible proposal.
export function needsOrderReview(layout: Layout, prompt: string, ops: string[]) {
  const expected = liveIntent(layout, prompt)
  if (expected !== undefined) return JSON.stringify(expected) !== JSON.stringify(ops)
  return ops.some(op => /^(?:before|after|add) /.test(op))
    || /(?:^|\s)(?:за|перед|после|между|выше|ниже|под|над)(?:\s|$)/i.test(prompt)
}
