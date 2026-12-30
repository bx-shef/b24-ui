import type { FieldKey, FilterCondition, FilterExpression, FilterPreset, FilterScalar, FilterSchema, FilterScope, FilterValue, PresetScope, PresetStore } from '../types/filter'

interface StoragePort {
  getItem(key: string): string | null
  /** A returned promise must settle before the mutation is acknowledged. */
  setItem(key: string, value: string): unknown
}
interface Options {
  /** Omit only to keep the legacy single-filter namespace. */
  filterId?: string
  scope: FilterScope
  schema: FilterSchema
  /** Explicit host allowlists. Never pass raw search strings or entity labels. */
  titles: readonly string[]
  allow: (condition: FilterCondition) => boolean
  catalog?: FilterPreset[]
  /** Editable starter rows used only when this scope has never been saved. */
  initialPersonal?: readonly FilterPreset[]
  /** Custom ports must be single-writer or provide their own coordination. */
  storage?: StoragePort
}

function check(ok: unknown, code = 'conflict'): asserts ok {
  if (!ok) throw new Error(code)
}

/** Build the storage key for one preset scope across schema revisions so older records can be migrated. */
export function presetKey(scope: PresetScope, filterId?: string) {
  const parts = [scope.memberId, scope.install, scope.user, scope.dataset, scope.context, scope.kind]
  if (filterId !== undefined) parts.push(filterId)
  check([...parts, scope.revision].every(v => typeof v === 'string' && v.trim()), 'invalid')
  check(['personal', 'system', 'shared'].includes(scope.kind), 'invalid')
  return 'b24.filter.' + JSON.stringify(parts)
}

function copy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value))
}

// A host predicate may check only the ID. Reject hidden labels and arbitrary
// metadata before handing it a value, including inside arrays and ranges.
function validateScalar(value: FilterScalar) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value)) return
  check(typeof value === 'object' && !Array.isArray(value))
  const only = (...keys: string[]) => check(Object.keys(value).every(k => keys.includes(k)))
  if ('entityType' in value) {
    only('entityType', 'id', 'recursive', 'all')
    check(typeof value.entityType === 'string' && (typeof value.id === 'string' || Number.isSafeInteger(value.id)))
    check([value.recursive, value.all].every(v => v === undefined || typeof v === 'boolean'))
  } else if ('amount' in value) {
    only('amount', 'currency')
    check(typeof value.amount === 'string' && typeof value.currency === 'string')
  } else {
    only('period', 'timezone', 'n', 'year', 'month', 'quarter', 'start', 'end')
    check(typeof value.period === 'string' && typeof value.timezone === 'string')
    check([value.n, value.year, value.month, value.quarter].every(v => v === undefined || Number.isSafeInteger(v)))
    check([value.start, value.end].every(v => v === undefined || typeof v === 'string'))
  }
}

/** Reject values that cannot round-trip through preset or view storage. */
export function validateValue(value: FilterValue) {
  if (Array.isArray(value)) value.forEach(validateScalar)
  else if (value && typeof value === 'object' && 'from' in value) {
    check(Object.keys(value).length === 2 && 'to' in value)
    validateScalar(value.from)
    validateScalar(value.to)
  } else validateScalar(value)
}

/** Create a scoped store that validates personal edits against the schema and keeps catalog presets read-only. */
export function createPresetStore(options: Options) {
  const { memberId, install, user, dataset, context, revision } = options.scope
  const base = { memberId, install, user, dataset, context, revision }
  const personal = { ...base, kind: 'personal' as const }
  const key = presetKey(personal, options.filterId)
  const schema = copy(options.schema)
  const titles = new Set(options.titles)
  const catalog = copy(options.catalog ?? [])
  const initial = copy(options.initialPersonal ?? [])
  check(schema.version === 1 && schema.datasetId === dataset && schema.revision === revision)

  const catalogIds = new Set(catalog.map(p => p.id))
  check(catalogIds.size === catalog.length)

  function authorize(scope: PresetScope) {
    check(presetKey(scope) === presetKey({ ...base, kind: scope.kind }), 'forbidden')
    check(scope.revision === revision)
  }
  function field(key: FieldKey) {
    const f = schema.fields.find(f => f.key === key)
    check(f && !f.disabled && f.permissions.filterable && f.capabilities.filterable)
    return f
  }
  function clean(expr: FilterExpression): FilterExpression {
    if ('conditions' in expr) {
      check(['and', 'or'].includes(expr.logic) && Array.isArray(expr.conditions))
      return { logic: expr.logic, conditions: expr.conditions.map(clean) }
    }
    const condition = { field: expr.field, operator: expr.operator, value: expr.value }
    check(field(expr.field).operators.includes(expr.operator))
    validateValue(condition.value)
    check(options.allow(copy(condition)), 'forbidden')
    return condition
  }
  function normalize(p: FilterPreset, kind: PresetScope['kind']): FilterPreset {
    authorize(p.scope)
    check(p.scope.kind === kind && p.version === 1 && Number.isSafeInteger(p.revision) && p.revision >= 0)
    check(typeof p.id === 'string' && /^[\w.-]{1,96}$/.test(p.id))
    check(typeof p.name === 'string' && p.name.trim() && (kind !== 'personal' || titles.has(p.name)), 'forbidden')
    check(Array.isArray(p.visibleFields))
    p.visibleFields.forEach(field)
    const applied = clean(p.applied)
    check('conditions' in applied)
    const writable = kind === 'personal'
    return {
      id: p.id, version: 1, revision: p.revision, name: p.name, scope: { ...base, kind },
      applied, visibleFields: [...p.visibleFields], pinned: p.pinned === true, isDefault: p.isDefault === true,
      permissions: { edit: writable && p.permissions?.edit === true, delete: writable && p.permissions?.delete === true }
    }
  }
  function storage() {
    if (options.storage) return options.storage
    check(typeof window !== 'undefined', 'unavailable')
    return window.localStorage
  }
  function requiresLock(port: StoragePort) {
    if (!options.storage) return true
    // An explicitly injected localStorage is shared too. A blocked browser
    // storage getter must not prevent an isolated in-memory port from working.
    try {
      return typeof window !== 'undefined' && port === window.localStorage
    } catch {
      return false
    }
  }
  function decode(raw: string | null) {
    const data = raw === null
      ? { version: 1, revision, items: copy(initial) }
      : JSON.parse(raw)
    check(data.version === 1 && typeof data.revision === 'string' && Array.isArray(data.items))
    const items = data.items as FilterPreset[]
    check(new Set(items.map(p => p.id)).size === items.length)
    let highest = 0
    for (const p of items) {
      check(p.scope.kind === 'personal' && p.scope.revision === data.revision && !catalogIds.has(p.id))
      authorize({ ...p.scope, revision })
      check(Number.isSafeInteger(p.revision) && p.revision > 0)
      highest = Math.max(highest, p.revision)
    }
    const sequence = data.sequence ?? highest
    check(Number.isSafeInteger(sequence) && sequence >= highest)
    return { revision: String(data.revision), items, sequence: Number(sequence) }
  }
  function read(data = decode(storage().getItem(key))) {
    check(data.revision === revision)
    return normalizeDefault(data.items.map(p => normalize(p, 'personal')))
  }
  function normalizeDefault(items: FilterPreset[]) {
    // Legacy data allowed independent pins. Keep the explicit default first.
    const active = items.find(p => p.isDefault) ?? items.find(p => p.pinned)
    for (const p of items) p.pinned = p.isDefault = p === active
    return items
  }
  async function write<T>(change: (items: FilterPreset[], next: number) => T, expectedRaw?: string): Promise<T> {
    const port = storage()
    const commit = async () => {
      const raw = port.getItem(key)
      if (expectedRaw !== undefined) check(raw === expectedRaw)
      const data = decode(raw)
      const items = expectedRaw === undefined ? read(data) : data.items
      // Keep the high-water mark even after the last deletion.
      const sequence = data.sequence + 1
      check(Number.isSafeInteger(sequence))
      const result = change(items, sequence)
      await port.setItem(key, JSON.stringify({ version: 1, revision, sequence, items }))
      return copy(result)
    }
    if (typeof navigator !== 'undefined' && typeof navigator.locks?.request === 'function') return navigator.locks.request(key, commit)
    check(!requiresLock(port), 'web-locks-required')
    return commit()
  }
  // Expose field keys only. Confirm against the exact original bytes under
  // the same lock as save/remove, never against a newly refreshed snapshot.
  function prepareMigration() {
    const raw = storage().getItem(key)
    check(raw !== null)
    const data = decode(raw)
    const keys = new Set<FieldKey>()
    function visit(expr: FilterExpression, map: (key: FieldKey) => FieldKey) {
      if ('conditions' in expr) expr.conditions.forEach(child => visit(child, map))
      else expr.field = map(expr.field)
    }
    for (const p of data.items) {
      check(p.permissions?.edit === true, 'forbidden')
      p.visibleFields.forEach(k => keys.add(k))
      visit(p.applied, (k) => {
        keys.add(k)
        return k
      })
    }
    return {
      from: data.revision, to: revision, fields: [...keys],
      confirm(mapping: ReadonlyMap<FieldKey, FieldKey>) {
        const approved = new Map(mapping)
        function map(k: FieldKey) {
          const next = approved.get(k)
          check(next)
          return next
        }
        return write((items, next) => {
          for (const [index, p] of items.entries()) {
            visit(p.applied, map)
            p.visibleFields = p.visibleFields.map(map)
            items[index] = normalize({ ...p, scope: personal, revision: next }, 'personal')
          }
          return normalizeDefault(items)
        }, raw)
      }
    }
  }
  function layout(expected: FilterPreset[], target?: { id: string, index: number }) {
    const previous = copy(expected)
    return write((items, next) => {
      check(items.length === previous.length && items.every((p, i) => {
        const old = previous[i]!
        authorize(old.scope)
        return old.scope.kind === 'personal' && old.id === p.id && old.revision === p.revision
      }))
      check(items.every(p => p.permissions.edit), 'forbidden')
      if (target) {
        const from = items.findIndex(p => p.id === target.id)
        check(from >= 0 && Number.isInteger(target.index) && target.index >= 0 && target.index < items.length)
        items.splice(target.index, 0, ...items.splice(from, 1))
      } else {
        items.sort((a, b) => a.name.localeCompare(b.name))
        for (const p of items) p.pinned = p.isDefault = false
      }
      items.forEach(p => p.revision = next)
      return items
    })
  }
  const store: PresetStore = {
    async list(scope, signal) {
      signal.throwIfAborted()
      authorize(scope)
      const items = scope.kind === 'personal'
        ? read()
        : catalog.filter(p => p.scope.kind === scope.kind).map(p => normalize(p, scope.kind))
      return copy(items.map((p, order) => ({ ...p, order })))
    },
    async save(input, expected) {
      check(input.scope.kind === 'personal', 'forbidden')
      const snapshot = copy(input)
      const preset = normalize(snapshot, 'personal')
      check(preset.revision === expected && !catalog.some(p => p.id === preset.id))
      return write((items, next) => {
        const index = items.findIndex(p => p.id === preset.id)
        check((items[index]?.revision ?? 0) === expected)
        const old = items[index]
        if (old) {
          check(old.permissions.edit, 'forbidden')
          preset.permissions = old.permissions
        }
        // Accept either legacy flag when a client changes only that flag.
        const active = snapshot.pinned !== undefined && (snapshot.isDefault === undefined || (old && preset.isDefault === old.isDefault))
          ? preset.pinned
          : preset.isDefault
        preset.pinned = preset.isDefault = active
        if (active) {
          for (const p of items) {
            if (p.id !== preset.id && p.isDefault) {
              check(p.permissions.edit, 'forbidden')
              p.pinned = p.isDefault = false
              p.revision = next
            }
          }
        }
        preset.revision = next
        items[index < 0 ? items.length : index] = preset
        return preset
      })
    },
    async remove(scope, id, expected) {
      authorize(scope)
      check(scope.kind === 'personal', 'forbidden')
      await write((items) => {
        const index = items.findIndex(p => p.id === id)
        check(items[index]?.revision === expected && expected > 0)
        check(items[index]?.permissions.delete, 'forbidden')
        items.splice(index, 1)
        return true
      })
    }
  }
  return { ...store, layout, prepareMigration }
}
