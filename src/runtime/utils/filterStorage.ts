import type { FieldKey, FilterExpression, FilterGroup, FilterPreset, FilterScope, FilterSnapshot, Query } from '../types/filter'
import { labels } from './operatorCodec'
import { validateValue } from './presetStore'

export interface LayoutState {
  visibleFields: FieldKey[]
  select: FieldKey[]
}

export interface ViewState {
  snapshot: Omit<FilterSnapshot, 'summary'>
  sorting: Query['sorting']
  pageSize: number
}

interface StateStore<T> {
  load(scope: FilterScope, filterId: string): Promise<T | null>
  save(scope: FilterScope, filterId: string, value: T): Promise<void>
  clear(scope: FilterScope, filterId: string): Promise<void>
}

export type LayoutStore = StateStore<LayoutState>
export type ViewStore = StateStore<ViewState>

function check(ok: unknown): asserts ok {
  if (!ok) throw new Error('invalid')
}

function fieldKey(id: FieldKey) {
  check(typeof id === 'string' && id.includes('.'))
  return id
}

function fields(ids: FieldKey[]) {
  check(Array.isArray(ids) && new Set(ids).size === ids.length)
  return Array.from(ids, fieldKey)
}

function expression(expr: FilterExpression): FilterExpression {
  if ('conditions' in expr) return group(expr)
  check(!('logic' in expr))
  const { field, operator } = expr
  const value = Array.isArray(expr.value) ? Array.from(expr.value) : expr.value
  check(typeof operator === 'string' && Object.hasOwn(labels, operator))
  validateValue(value)
  return { field: fieldKey(field), operator, value }
}

function group(input: FilterGroup): FilterGroup {
  check(!('field' in input || 'operator' in input || 'value' in input))
  const { logic, conditions } = input
  check((logic === 'and' || logic === 'or') && Array.isArray(conditions))
  return { logic, conditions: Array.from(conditions, expression) }
}

function layout({ visibleFields, select }: LayoutState): LayoutState {
  return { visibleFields: fields(visibleFields), select: fields(select) }
}

function view({ snapshot, sorting, pageSize }: ViewState): ViewState {
  const { search, presetId, applied, visibleFields } = snapshot
  check(search === undefined || typeof search === 'string')
  check(presetId === undefined || (typeof presetId === 'string' && presetId.trim()))
  check(Number.isSafeInteger(pageSize) && pageSize > 0)
  check(Array.isArray(sorting) && new Set(sorting.map(item => item.id)).size === sorting.length)
  return {
    snapshot: { search, presetId, applied: group(applied), visibleFields: fields(visibleFields) },
    sorting: Array.from(sorting, ({ id, desc }) => {
      check(typeof desc === 'boolean')
      return { id: fieldKey(id), desc }
    }),
    pageSize
  }
}

// On save the host may pass a richer snapshot, including summary tokens.
// On load, silently dropping unexpected keys could lose a misplaced restriction.
function checkStoredKeys(raw: unknown, normalized: unknown) {
  if (!raw || typeof raw !== 'object' || raw === normalized) return
  check(normalized && typeof normalized === 'object')
  for (const [key, item] of Object.entries(raw)) {
    check(Object.hasOwn(normalized, key))
    checkStoredKeys(item, Reflect.get(normalized, key))
  }
}

export interface AsyncFilterStorage {
  getItem(key: string): Promise<string | null>
  setItem(key: string, value: string): Promise<void>
  removeItem(key: string): Promise<void>
}

type Transport = (Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | AsyncFilterStorage) & {
  /** Enumerate storage keys to detect a saved view belonging to an older schema. */
  keys?: () => Iterable<string> | Promise<Iterable<string>>
}

/**
 * Store only the requested layout or applied view. Omit search before saving when private.
 * Missing keys resolve to null. Invalid records and storage failures reject the operation.
 * Hosts must check the current schema, permissions and preset availability before use.
 */
export function createFilterStorage(storage: Transport): { layout: LayoutStore, view: ViewStore } {
  // Synchronous transports (including localStorage) retain immediate side effects.
  // Only overlapping writes to the very same record need to wait.
  const pending = new Map<string, Promise<void>>()
  function write(key: string, operation: () => void | Promise<void>) {
    const previous = pending.get(key)
    const result = previous ? previous.then(operation, operation) : operation()
    if (!result || typeof result.then !== 'function') return
    const current = Promise.resolve(result).finally(() => {
      if (pending.get(key) === current) pending.delete(key)
    })
    pending.set(key, current)
    return current
  }

  function store<T>(kind: 'layout' | 'view', normalize: (value: T) => T): StateStore<T> {
    function key(scope: FilterScope, filterId: string) {
      const parts = [scope.memberId, scope.install, scope.user, scope.context, scope.dataset, scope.revision, filterId]
      check(parts.every(part => typeof part === 'string' && part.trim()))
      return 'b24.filter.' + kind + '.v1.' + JSON.stringify(parts)
    }

    return {
      async load(scope, filterId) {
        const id = key(scope, filterId)
        // Read our previous save/clear, including a queued write on this key.
        const prior = pending.get(id)
        if (prior) await prior
        const raw = await storage.getItem(id)
        if (raw === null) {
          if (kind === 'view') {
            const prefix = 'b24.filter.view.v1.'
            const keys = typeof storage.keys === 'function'
              ? await storage.keys()
              : Object.keys(storage)
            for (const other of keys) {
              if (other === id || !other.startsWith(prefix)) continue
              // Enumerating a shared store can encounter unrelated malformed keys.
              // The record for our exact key is still strictly checked below.
              let parts: unknown
              try {
                parts = JSON.parse(other.slice(prefix.length))
              } catch {
                continue
              }
              if (Array.isArray(parts) && parts.length === 7 && typeof parts[5] === 'string' && parts[5].trim()
                && key({ ...scope, revision: parts[5] }, filterId) === other) throw new Error('schema-changed')
            }
          }
          return null
        }
        const record = JSON.parse(raw)
        check(record.version === 1)
        const value = normalize(record.value)
        checkStoredKeys(record, { version: 1, value })
        return value
      },
      async save(scope, filterId, value) {
        const id = key(scope, filterId)
        const raw = JSON.stringify({ version: 1, value: normalize(value) })
        return write(id, () => storage.setItem(id, raw))
      },
      async clear(scope, filterId) {
        const id = key(scope, filterId)
        return write(id, () => storage.removeItem(id))
      }
    }
  }

  return { layout: store('layout', layout), view: store('view', view) }
}

/** Resolve startup precedence before the host validates keys against the current schema. */
export async function resolveFilterView(options: {
  explicit?: ViewState
  load: () => Promise<ViewState | null>
  initial?: ViewState
  pinned?: FilterPreset
  defaults: ViewState
}): Promise<ViewState> {
  const chosen = options.explicit ?? await options.load() ?? options.initial
  if (chosen) return view(chosen)
  const { pinned, defaults } = options
  if (!pinned) return view(defaults)
  return view({
    ...defaults,
    snapshot: {
      presetId: pinned.id,
      applied: { logic: 'and', conditions: [pinned.applied] },
      visibleFields: pinned.visibleFields
    }
  })
}
