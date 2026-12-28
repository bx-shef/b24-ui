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
  deal: [id, title, field('categoryId', 'Воронка', 'integer'), field('stageId', 'Стадия', 'string'),
    field('opportunity', 'Сумма', 'double'), field('UF_CRM_QA_FLAG', 'Подтверждено', 'boolean'),
    field('UF_CRM_QA_TAGS', 'Метки', 'array', { multiple: true, elementType: 'string', sortable: false, filterable: false }),
    field('UF_CRM_QA_DATE', 'Дата проверки', 'datetime')],
  contact: [id, field('firstName', 'Имя', 'string')],
  company: [id, title],
  smartprocess1038: [id, title, field('categoryId', 'Воронка', 'integer')]
}
const rows = {
  deal: Array.from({ length: 120 }, (_, i) => ({
    id: i + 1, title: i === 0 ? '' : ('Сделка ' + (i + 1)), categoryId: i % 4 === 3 ? 1 : 0,
    stageId: i % 4 === 3 ? 'C1:NEW' : ['NEW', 'WON', 'LOSE'][i % 3],
    opportunity: i === 1 ? null : i * 10.25, UF_CRM_QA_FLAG: [false, null, true][i % 3],
    UF_CRM_QA_TAGS: i % 2 ? ['QA', 'UTM'] : [],
    UF_CRM_QA_DATE: new Date(Date.UTC(2026, 11, 1, 20, 30) + i * 3600000).toISOString()
  })),
  company: [{ id: 1, title: 'Компания А' }, { id: 2, title: 'Компания Б' }],
  contact: [{ id: 1, firstName: 'Контакт 1' }, { id: 2, firstName: 'Контакт 2' }],
  smartprocess1038: [{ id: 1, categoryId: 69, title: 'Процесс QA' }]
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
    const number = ['integer', 'double'].includes(f.type)
    if (number ? !Number.isFinite(v) || (f.type === 'integer' && !Number.isInteger(v)) : typeof v !== (f.type === 'boolean' ? 'boolean' : 'string')) bad('INVALIDFILTER')
    if (f.type === 'datetime' && (!/T.*(?:Z|[+-]\d\d:\d\d)$/.test(v) || !Number.isFinite(Date.parse(v)))) bad('INVALIDFILTER')
    if (op !== '=' && (!(number || f.type === 'datetime') || !['>', '>=', '<', '<='].includes(op))) bad('UNKNOWNFILTEROPERATOR')
    const norm = x => f.type === 'datetime' ? Date.parse(x) : x
    return (row) => {
      if (row[key] == null) return false
      const a = norm(row[key]), b = norm(v)
      return op === '=' ? a === b : op === '>' ? a > b : op === '>=' ? a >= b : op === '<' ? a < b : a <= b
    }
  })
  return (row, logic = 'and') => logic === 'or' ? tests.some(t => t(row)) : tests.every(t => t(row))
}
export function mockRest({ fault, latency = 0, aggregate = true } = {}) {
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
    const match = rows[kind].filter(row => test(row))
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
