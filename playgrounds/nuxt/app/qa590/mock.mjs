// QA only. Synthetic fixtures. No portal, credentials, network or writes.
const fail = (code, status = 400) => {
  throw Object.assign(new Error(code), { code, status })
}
const bad = reason => fail('BITRIX_REST_V3_EXCEPTION_' + reason + 'EXCEPTION')
const field = (name, title, type, opts = {}) => ({
  name, title, type, filterable: true, sortable: true, editable: name !== 'id',
  multiple: false, elementType: null, ...opts
})
const id = field('id', 'ID', 'integer')
const title = field('title', 'Название', 'string')
const schemas = {
  deal: [id, title, field('categoryId', 'Воронка', 'integer'), field('stageId', 'Стадия', 'string'), field('stageSemanticId', 'Группа стадий', 'string'),
    field('opportunity', 'Сумма', 'double'), field('UF_CRM_QA_FLAG', 'Подтверждено', 'boolean'),
    field('UF_CRM_QA_TAGS', 'Метки', 'array', { multiple: true, elementType: 'string', sortable: false, filterable: false }),
    field('UF_CRM_QA_DATE', 'Дата проверки', 'datetime'),
    field('assignedById', 'Ответственный', 'integer'), field('contactId', 'Контакт', 'integer'),
    field('companyId', 'Компания', 'integer'), field('currencyId', 'Валюта', 'string'),
    field('begindate', 'Дата начала', 'datetime'), field('closedate', 'Дата завершения', 'datetime'),
    field('createdTime', 'Когда создана', 'datetime'), field('updatedTime', 'Когда изменена', 'datetime'),
    field('sourceId', 'Источник', 'string'), field('typeId', 'Тип сделки', 'string'),
    field('probability', 'Вероятность', 'integer'), field('opened', 'Доступна для всех', 'boolean'),
    field('closed', 'Закрыта', 'boolean'), field('comments', 'Комментарий', 'string'),
    field('createdBy', 'Кем создана', 'integer'), field('updatedBy', 'Кем изменена', 'integer'),
    field('taxValue', 'Сумма налога', 'double'), field('product', 'Товар', 'string'),
    field('companyName', 'Название компании', 'string'), field('companyIndustry', 'Сфера деятельности', 'string'),
    field('contactName', 'Имя контакта', 'string'), field('contactPost', 'Должность', 'string'),
    field('activityTitle', 'Тема дела', 'string'), field('activityDeadline', 'Крайний срок', 'datetime')],
  contact: [id, field('firstName', 'Имя', 'string')],
  company: [id, title, field('companyType', 'Тип компании', 'string'), field('industry', 'Сфера деятельности', 'string'), field('createdTime', 'Дата создания', 'datetime')],
  smartprocess1038: [id, title, field('categoryId', 'Воронка', 'integer')]
}
const date = offset => new Date(Date.UTC(2026, 11, 1 + offset)).toISOString()
const rows = {
  deal: Array.from({ length: 120 }, (_, i) => ({
    id: i + 1, title: i === 0 ? '' : ('Сделка ' + (i + 1)), categoryId: i % 4 === 3 ? 1 : 0,
    stageSemanticId: ['P', 'S', 'F'][i % 3],
    stageId: i % 4 === 3
      ? 'C1:NEW'
      : i % 3 === 0
        ? ['NEW', 'PREPARATION', 'PREPAYMENT_INVOICE', 'EXECUTING', 'FINAL_INVOICE'][i % 5]
        : i % 3 === 1 ? 'WON' : 'LOSE',
    assignedById: i < 40 ? 1 : 2 + Math.floor(i / 4) * 3 + i % 4 - 30, contactId: i % 59 + 1,
    companyId: i % 2 + 1, currencyId: 'RUB', begindate: date(i), closedate: date(i + 5),
    createdTime: date(i - 1), updatedTime: date(i + 2), sourceId: i % 2 ? 'Сайт' : 'Звонок',
    typeId: i % 2 ? 'Продажа' : 'Услуга', probability: i % 101, opened: i % 2 === 0,
    closed: i % 3 !== 0, comments: 'Заказ ' + (i + 1), createdBy: 1, updatedBy: 2,
    taxValue: i * 2, product: i % 2 ? 'Монтаж' : 'Доставка',
    companyName: i % 2 ? 'Компания Б' : 'Компания А', companyIndustry: i % 2 ? 'Торговля' : 'Строительство',
    contactName: 'Контакт ' + (i % 59 + 1), contactPost: i % 2 ? 'Директор' : 'Менеджер',
    activityTitle: i % 2 ? 'Звонок' : 'Встреча', activityDeadline: date(i + 3),
    opportunity: i === 1 ? null : i * 10.25, UF_CRM_QA_FLAG: [false, null, true][i % 3],
    UF_CRM_QA_TAGS: i % 2 ? ['QA', 'UTM'] : [],
    UF_CRM_QA_DATE: new Date(Date.UTC(2026, 11, 1, 20, 30) + i * 3600000).toISOString()
  })),
  company: [{ id: 1, title: 'Компания А', companyType: 'CUSTOMER', industry: 'Строительство', createdTime: date(0) }, { id: 2, title: 'Компания Б', companyType: 'SUPPLIER', industry: 'Торговля', createdTime: date(1) }],
  contact: [{ id: 1, firstName: 'Контакт 1' }, { id: 2, firstName: 'Контакт 2' }],
  smartprocess1038: [{ id: 1, categoryId: 69, title: 'Процесс QA' }]
}
export function displayTitle(title) {
  return title || 'Без названия'
}

// Only the local fixture resolves presence checks. No extra REST operators are implied.
export function matchingIds(key, operator) {
  const [, entity, name] = key.split('.')
  return rows[entity].filter(row => (row[name] == null || row[name] === '') === (operator === 'empty')).map(row => row.id)
}
const copy = x => structuredClone(x)
const envelope = items => ({ result: { items: copy(items) } })
function project(items, select, allowed) {
  if (!Array.isArray(select) || !select.length || select.some(k => !allowed.includes(k))) bad('INVALIDSELECT')
  return items.map(item => Object.fromEntries(select.map(k => [k, item[k]])))
}
function predicate(nodes, fields, depth = 0) {
  if (depth > 12 || !Array.isArray(nodes)) bad('INVALIDFILTER')
  const tests = nodes.map((n) => {
    if (!Array.isArray(n)) {
      if (!n || !['and', 'or'].includes(n.logic) || !n.conditions?.length || n.negative !== undefined) bad('INVALIDFILTER')
      const group = predicate(n.conditions, fields, depth + 1)
      return row => group(row, n.logic)
    }
    if (n.length !== 3) bad('INVALIDFILTER')
    const [key, op, v] = n
    const f = fields.find(f => f.name === key)
    if (!f) bad('UNKNOWNDTOPROPERTY')
    if (!f.filterable || v == null) bad('INVALIDFILTER')
    if (op === 'in') {
      if (!Array.isArray(v) || !v.length) bad('INVALIDFILTER')
      const choices = predicate(v.map(item => [key, '=', item]), fields, depth + 1)
      return row => choices(row, 'or')
    }
    const number = ['integer', 'double'].includes(f.type)
    if (number ? !Number.isFinite(v) || (f.type === 'integer' && !Number.isInteger(v)) : typeof v !== (f.type === 'boolean' ? 'boolean' : 'string')) bad('INVALIDFILTER')
    if (f.type === 'datetime' && (!/T.*(?:Z|[+-]\d\d:\d\d)$/.test(v) || !Number.isFinite(Date.parse(v)))) bad('INVALIDFILTER')
    if (op !== '=' && (!(number || f.type === 'datetime') || !['>', '>=', '<', '<='].includes(op))) bad('UNKNOWNFILTEROPERATOR')
    const norm = x => f.type === 'datetime' ? Date.parse(x) : x
    return (row) => {
      if (key === 'title' && op === '=' && !row.title && v.trim()) {
        return displayTitle(row.title).toLocaleLowerCase('ru') === v.trim().toLocaleLowerCase('ru')
      }
      if (row[key] == null) return false
      const a = norm(row[key]), b = norm(v)
      return op === '=' ? a === b : op === '>' ? a > b : op === '>=' ? a >= b : op === '<' ? a < b : a <= b
    }
  })
  return (row, logic = 'and') => logic === 'or' ? tests.some(t => t(row)) : tests.every(t => t(row))
}
export function mockRest({ search = '', fault, latency = 0, aggregate = true } = {}) {
  const calls = []
  const methods = Object.keys(schemas).flatMap(t => ['field.list', 'list', ...(aggregate ? ['aggregate'] : [])].map(op => 'crm.' + t + '.' + op))
  async function call(method, params = {}, signal) {
    calls.push(copy({ method, params }))
    signal?.throwIfAborted()
    if (latency) await new Promise(resolve => setTimeout(resolve, latency))
    signal?.throwIfAborted()
    if (fault === '403') fail('BITRIX_REST_V3_EXCEPTION_ACCESSDENIEDEXCEPTION', 403)
    if (fault === '500') fail('INTERNAL_SERVER_ERROR', 500)
    if (fault === '429') fail('QUERY_LIMIT_EXCEEDED', 429)
    if (method === 'rest.documentation.openapi') return { result: { paths: Object.fromEntries(methods.map(m => ['/' + m, { post: {} }])) } }
    if (fault === '404') fail('NOT_FOUND', 404)
    if (fault === 'missing' || !methods.includes(method)) fail('BITRIX_REST_V3_EXCEPTION_METHODNOTFOUNDEXCEPTION', 404)
    const kind = method.split('.')[1], fields = schemas[kind]
    if (method.endsWith('.field.list')) {
      const keys = Object.keys(id)
      return envelope(project(fields, params.select ?? keys, keys))
    }
    const test = predicate(params.filter ?? [], fields)
    const terms = search.toLocaleLowerCase('ru').split(/\s+/).filter(Boolean)
    const match = rows[kind].filter((row) => {
      if (!test(row)) return false
      if (!terms.length) return true
      const index = [displayTitle(row.title), row.companyName, row.contactName, row.industry, row.comments, row.product].join(' ').toLocaleLowerCase('ru')
      return terms.every(term => index.includes(term))
    })
    if (method.endsWith('.aggregate')) {
      if (JSON.stringify(params.select) !== '{"count":["id"]}') bad('INVALIDSELECT')
      return { result: { count: { id: String(match.length) } } }
    }
    const order = Object.entries(params.order ?? { id: 'ASC' })
    for (const [k, d] of order) if (!fields.some(f => f.name === k && f.sortable) || !['ASC', 'DESC'].includes(d))bad('INVALIDORDER')
    match.sort((a, b) => {
      for (const [k, d] of order) {
        if (a[k] === b[k]) continue
        if (a[k] == null) return 1
        if (b[k] == null) return -1
        return (a[k] < b[k] ? -1 : 1) * (d === 'DESC' ? -1 : 1)
      }
      return a.id - b.id
    })
    const { limit = 50, page, offset } = params.pagination ?? {}
    if ((page !== undefined && offset !== undefined) || !Number.isSafeInteger(limit) || limit < 1
      || (page !== undefined && (!Number.isSafeInteger(page) || page < 1))
      || (offset !== undefined && (!Number.isSafeInteger(offset) || offset < 0))) bad('INVALIDPAGINATION')
    const start = offset ?? ((page ?? 1) - 1) * limit
    return envelope(project(match.slice(start, start + limit), params.select ?? ['id'], fields.map(f => f.name)))
  }
  return { calls, call }
}
