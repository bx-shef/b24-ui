import type { FieldCapabilities, FieldKey, FieldSchema, FieldType, FilterDataSource, FilterErrorCode, FilterExpression, FilterGroup, FilterOperator, FilterSchema, FilterScope, Query } from '../../../../src/runtime/types/filter'
import { copyFilterRequest } from '../../../../src/runtime/utils/filter-page'
import { periodBounds } from '../../../../src/runtime/utils/filterPeriod'

type Row = Record<string, unknown>
type Comparison = '=' | '>' | '>=' | '<' | '<='
type Node = [string, Comparison | 'in', unknown] | { logic: 'and' | 'or', conditions: Node[] }
type Params = { filter?: Node[], order?: Record<string, string>, select?: string[], pagination?: { page: number, limit: number } }
interface Reply {
  isSuccess: boolean
  getData(): unknown
  getErrors(): Iterable<unknown>
  getStatus?(): number
}
export interface SdkReads {
  crmSegment(id: number, ids?: ReadonlySet<number>): string | undefined
  crmReadVersion(id: number, op: 'list' | 'get' | 'aggregate', paths: Row, ids?: ReadonlySet<number>): 'v2' | 'v3' | undefined
  actions: {
    auto?: { call: { make(input: { method: string, params: Params, signal: AbortSignal, v2Fallback: { method: string, params: Record<string, unknown> } }): Promise<Reply> } }
    v3: {
      call: { make(input: { method: string, params?: Params, signal: AbortSignal }): Promise<Reply> }
      aggregate: { make(input: { method: string, select: { count: string[] }, params: { filter: Node[] } }): Promise<Reply> }
    }
  }
}

interface Host {
  scope: FilterScope
  locale?: string
  entity: number
  smartProcessIds?: ReadonlySet<number>
  baseScope: FilterGroup
  permissions(name: string): FieldCapabilities
  operators(name: string): readonly FilterOperator[]
  // Only a host that guarantees equivalent scope, ordering, projection and result shape may opt in.
  equivalentList?: (params: Params) => { method: string, params: Record<string, unknown> } | undefined
  options?: FilterDataSource<Row>['listOptions']
}

function fail(code: FilterErrorCode): never {
  throw Object.assign(new Error(code), { code })
}
function record(value: unknown): value is Row {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}
function check(value: unknown): asserts value {
  if (!value) fail('invalid')
}

async function read(request: () => Promise<Reply>, signal: AbortSignal) {
  signal.throwIfAborted()
  let response: Reply
  try {
    response = await request()
  } catch (error) {
    signal.throwIfAborted()
    if (record(error)) classify([error], Number(error.status))
    fail('network')
  }
  signal.throwIfAborted()
  if (!response.isSuccess) classify([...response.getErrors()], response.getStatus?.())
  const data = response.getData()
  check(record(data))
  return data
}
function classify(errors: unknown[], status?: number): never {
  status = status || Number(errors.filter(record)[0]?.status)
  const codes = errors.filter(record).map(error => error.code)
  if (codes.includes('JSSDK_CALL_ABORTED')) fail('cancelled')
  if (status === 403 || status === 401 || codes.includes('BITRIX_REST_V3_EXCEPTION_ACCESSDENIEDEXCEPTION')) fail('forbidden')
  if (status === 429 || codes.includes('QUERY_LIMIT_EXCEEDED')) fail('rateLimit')
  if (status && status >= 500) fail('server')
  if (codes.length === 1 && codes[0] === 'BITRIX_REST_V3_EXCEPTION_METHODNOTFOUNDEXCEPTION') fail('unavailable')
  if (status === 400) fail('invalid')
  fail('network')
}
function items(result: unknown) {
  check(record(result) && Array.isArray(result.items) && result.items.every(record))
  return result.items as Row[]
}

const types = new Map<string, FieldType>([
  ['integer', 'integer'], ['int', 'integer'], ['double', 'number'], ['float', 'number'], ['number', 'number'],
  ['boolean', 'boolean'], ['bool', 'boolean'], ['string', 'string'], ['datetime', 'datetime'], ['date', 'date']
])
function normalize(field: Row, host: Host, dataset: string): FieldSchema {
  const { name, type, elementType } = field
  check(typeof name === 'string' && name.trim() && typeof type === 'string')
  // CRM link collections report type=array, elementType=int and multiple=false.
  const links = ((dataset === 'crm.deal' && name === 'contactsId')
    || (name === 'observersId' && ['crm.deal', 'crm.contact', 'crm.company'].includes(dataset)))
  && type === 'array' && elementType === 'int'
  const multiple = field.multiple === true || links
  const kind = links ? 'entity' : types.get(multiple && typeof elementType === 'string' ? elementType : type) ?? 'unknown'
  const comparisons: Comparison[] = ['integer', 'number', 'datetime', 'date'].includes(kind) ? ['=', '>', '>=', '<', '<='] : ['=']
  const rules = field.validationRules ?? field.validation
  const constraints = record(rules) ? { ...rules } : Array.isArray(rules) ? { rules } : undefined
  const validation = links ? { ...constraints, allowAll: false, allowDepartments: false } : constraints
  // crm.deal.field.list advertises comments, but v3 rejects equality (HTTP 400).
  // Keep the column readable and reject stale conditions before list and aggregate.
  const filterable = field.filterable === true && !(dataset === 'crm.deal' && name === 'comments')
  const permissions = { ...host.permissions(name) }
  const allowed = permissions.filterable ? host.operators(name) : []
  const operators = multiple
    ? allowed.filter(op => links && (op === '=' || op === 'in'))
    : comparisons.filter(op => allowed.includes(op))
  return {
    key: `${dataset}.${name}`, name, title: (typeof field.title === 'string' && field.title) || name,
    ...(links ? { entityType: name === 'contactsId' ? 'contact' : 'user' } : {}),
    type: kind, sourceType: type, multiple, elementType: typeof elementType === 'string' ? elementType : undefined,
    validation: field.requiredGroups ? { ...validation, requiredGroups: field.requiredGroups } : validation,
    capabilities: {
      filterable, sortable: field.sortable === true,
      displayable: field.displayable !== false, editable: field.editable === true
    },
    permissions,
    operators: filterable && kind !== 'unknown' ? operators : []
  }
}

// Date.parse normalizes some impossible dates (for example February 31).
function calendarDate(value: string) {
  if (!/^\d{4}-\d\d-\d\d$/.test(value)) return false
  const time = Date.parse(value)
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value
}

function timestamp(value: string) {
  return /^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(value)
    && calendarDate(value.slice(0, 10)) && Number.isFinite(Date.parse(value))
}

function compile(query: Query, base: FilterGroup, schema: FilterSchema, locale = 'ru-RU') {
  const now = new Date()
  const fields = new Map(schema.fields.map(f => [f.key, f]))
  function resolve(key: FieldKey, flag: keyof FieldCapabilities) {
    const field = fields.get(key)
    check(field && field.permissions[flag] === true && field.capabilities[flag])
    return field
  }
  function node(expr: FilterExpression, depth = 0): Node {
    check(depth < 12 && record(expr))
    if ('conditions' in expr) {
      check((expr.logic === 'and' || expr.logic === 'or') && Array.isArray(expr.conditions) && expr.conditions.length)
      return { logic: expr.logic, conditions: expr.conditions.map(child => node(child, depth + 1)) }
    }
    const field = resolve(expr.field, 'filterable')
    check(field.operators.includes(expr.operator))
    const value = expr.value
    if (field.multiple) {
      const values = expr.operator === 'in' ? value : [value]
      check(Array.isArray(values) && values.length > 0)
      const ids = values.map((item) => {
        // Direct numeric IDs remain supported for existing SDK consumers.
        if (typeof item === 'number') return item
        check(item && typeof item === 'object' && 'id' in item && item.entityType === field.entityType)
        check((item.all === undefined || item.all === false) && (item.recursive === undefined || item.recursive === false))
        check(typeof item.id === 'number' || (typeof item.id === 'string' && /^[1-9]\d*$/.test(item.id)))
        return Number(item.id)
      })
      check(ids.every(id => Number.isSafeInteger(id) && id > 0))
      return [field.name, 'in', ids]
    }
    if ((field.type === 'date' || field.type === 'datetime') && value && typeof value === 'object' && 'period' in value) {
      check(expr.operator === '=' && field.operators.includes('>=') && field.operators.includes('<'))
      let bounds
      try {
        bounds = periodBounds(value, locale, now)
      } catch {
        fail('invalid')
      }
      if (!bounds) fail('invalid')
      const dateOnly = field.type === 'date'
      return {
        logic: 'and',
        conditions: [
          [field.name, '>=', dateOnly ? bounds.start : bounds.from],
          [field.name, '<', dateOnly ? bounds.endExclusive : bounds.to]
        ]
      }
    }
    switch (field.type) {
      case 'integer': check(Number.isSafeInteger(value))
        break
      case 'number': check(Number.isFinite(value))
        break
      case 'boolean': check(typeof value === 'boolean')
        break
      case 'string': check(typeof value === 'string')
        break
      case 'date': check(typeof value === 'string' && calendarDate(value))
        break
      case 'datetime': check(typeof value === 'string' && timestamp(value))
        break
      default: fail('invalid')
    }
    return [field.name, expr.operator as Comparison, value]
  }
  // Bitrix v3 accepts a single group or a flat list of comparisons. Never
  // combine the base scope and user predicates as adjacent group objects.
  function flatten(expr: Node): Node[] {
    if (Array.isArray(expr)) return [expr]
    if (expr.logic === 'and') return expr.conditions.flatMap(flatten)
    if (expr.conditions.length === 1) return flatten(expr.conditions[0]!)
    const first = expr.conditions[0]
    if (Array.isArray(first) && expr.conditions.every(c => Array.isArray(c) && c[0] === first[0] && (c[1] === '=' || c[1] === 'in'))) {
      return [[first[0], 'in', expr.conditions.flatMap(c => Array.isArray(c) ? [c[2]].flat() : [])]]
    }
    return [expr]
  }
  const filter: Node[] = []
  for (const group of [base, query.applied]) {
    check(Array.isArray(group.conditions) && (group.logic === 'and' || group.logic === 'or'))
    if (group.conditions.length) filter.push(...flatten(node(group)))
    else check(group.logic === 'and')
  }
  check(filter.length <= 1 || filter.every(Array.isArray))
  const id: FieldKey = `${schema.datasetId}.id`
  const select = [...new Set([id, ...query.select].map(key => resolve(key, 'displayable').name))]
  const entries = query.sorting.map(({ id, desc }) => {
    check(typeof desc === 'boolean')
    return [resolve(id, 'sortable').name, desc ? 'DESC' : 'ASC'] as const
  })
  const order = Object.fromEntries(entries)
  check(Object.keys(order).length === entries.length)
  if (!Object.hasOwn(order, 'id')) order[resolve(id, 'sortable').name] = 'ASC'
  const { pageIndex, pageSize } = query
  check(Number.isSafeInteger(pageIndex) && Number.isSafeInteger(pageIndex + 1) && pageIndex >= 0 && Number.isSafeInteger(pageSize) && pageSize > 0)
  return { filter, select, order, pagination: { page: pageIndex + 1, limit: pageSize } }
}

// A new instance is mandatory after any identity, ACL, scope or schema change.
export function createCrmSource(sdk: SdkReads, host: Host): FilterDataSource<Row> {
  const scope = copyFilterRequest(host.scope)
  const base = copyFilterRequest(host.baseScope)
  const { dataset, revision, memberId, install, user, context } = scope

  const entity = host.entity
  const ids = new Set(host.smartProcessIds)
  const segment = sdk.crmSegment(entity, ids)
  check(segment && dataset === 'crm.' + segment && base && [memberId, install, user, context, revision].every(v => typeof v === 'string' && v.trim()))
  const matches = (input: Pick<FilterScope, 'memberId' | 'install' | 'user' | 'context'>) => input.memberId === memberId && input.install === install && input.user === user && input.context === context
  function authorize(input: FilterScope) {
    if (!matches(input) || input.dataset !== dataset) fail('forbidden')
    if (input.revision !== revision) fail('conflict')
  }

  const { v3 } = sdk.actions
  async function call(method: string, signal: AbortSignal, params?: Params) {
    const data = await read(() => v3.call.make({ method, params, signal }), signal)
    return data.result
  }
  async function discover(signal: AbortSignal) {
    const api = await call('rest.documentation.openapi', signal)
    check(record(api) && record(api.paths))
    const paths = api.paths
    const fieldMethod = dataset + '.field.list'
    const endpoint = paths['/' + fieldMethod]
    const version = (op: 'get' | 'list' | 'aggregate') => sdk.crmReadVersion(entity, op, paths, ids)
    if (version('list') !== 'v3' || !record(endpoint) || !Object.hasOwn(endpoint, 'post') || !record(endpoint.post)) fail('unavailable')
    const fields = items(await call(fieldMethod, signal)).map(f => normalize(f, host, dataset))
    check(new Set(fields.map(f => f.name)).size === fields.length)
    const schema: FilterSchema = { version: 1, revision, datasetId: dataset, fields }
    const id = fields.find(f => f.name === 'id')
    check(id)
    return {
      schema, canGet: version('get') === 'v3',
      canCount: version('aggregate') === 'v3' && id.permissions.filterable && id.capabilities.filterable
    }
  }

  let cached: Awaited<ReturnType<typeof discover>> | undefined
  const pending = new WeakMap<AbortSignal, ReturnType<typeof discover>>()
  async function metadata(signal: AbortSignal) {
    signal.throwIfAborted()
    if (cached) return cached
    let task = pending.get(signal)
    if (!task) {
      task = discover(signal)
      pending.set(signal, task)
    }
    try {
      const result = await task
      signal.throwIfAborted()
      cached = result
      return result
    } finally {
      pending.delete(signal)
    }
  }
  async function plan(query: Query, signal: AbortSignal) {
    const snapshot = copyFilterRequest(query)
    authorize(snapshot.scope)
    const { schema, canCount } = await metadata(signal)
    return { params: compile(snapshot, base, schema, host.locale), canCount }
  }

  return {
    async listDatasets(input, signal) {
      signal.throwIfAborted()
      if (!matches(input)) fail('forbidden')
      return [{ id: dataset, title: dataset, revision, kind: 'crm' }]
    },
    async getSchema(id, signal) {
      if (id !== dataset) fail('forbidden')
      return structuredClone((await metadata(signal)).schema)
    },
    async listOptions(key, input, signal) {
      const snapshot = copyFilterRequest(input)
      authorize(snapshot.scope)
      const field = (await metadata(signal)).schema.fields.find(f => f.key === key)
      if (!field?.permissions.filterable || !field.capabilities.filterable) fail('forbidden')
      if (!host.options) fail('unavailable')
      return host.options(key, snapshot, signal)
    },
    async list(query, signal) {
      const { params } = await plan(query, signal)
      const method = dataset + '.list'
      const v2Fallback = host.equivalentList?.(structuredClone(params))
      const auto = sdk.actions.auto
      if (v2Fallback && !auto) fail('unavailable')
      const result = v2Fallback && auto
        ? (await read(() => auto.call.make({ method, params, signal, v2Fallback }), signal)).result
        : await call(method, signal, params)
      const rows = items(result)
      check(rows.every(row => typeof row.id === 'string' || Number.isSafeInteger(row.id)))
      return rows.map(row => Object.fromEntries(params.select.map(key => [key, row[key]])))
    },
    async count(query, signal) {
      const { params: { filter }, canCount } = await plan(query, signal)
      if (!canCount) return null
      const data = await read(() => v3.aggregate.make({ method: dataset + '.aggregate', select: { count: ['id'] }, params: { filter } }), signal)
      check(record(data.count))
      const total = data.count.id
      if (typeof total === 'number' && Number.isSafeInteger(total) && total >= 0) return String(total)
      check(typeof total === 'string' && /^\d+$/.test(total))
      return total
    }
  }
}
