import type { FilterCount, FilterDataSource, FilterState, Query } from '../types/filter'

export interface FilterPage<Row> {
  items: Row[]
  count: FilterCount
}

/** Load rows and count together. Call cancel on scope changes and unmount to invalidate pending results. */
export function createFilterLoader<Row>(source: Pick<FilterDataSource<Row>, 'list' | 'count'>) {
  let generation = 0
  let active: AbortController | undefined
  function cancel() {
    generation++
    active?.abort()
    active = undefined
  }
  async function load(query: Query): Promise<FilterState<FilterPage<Row>>> {
    cancel()
    const ticket = generation
    active = new AbortController()
    const { signal } = active
    try {
      const snapshot = structuredClone(query)
      const [items, count] = await Promise.all([source.list(snapshot, signal), source.count(snapshot, signal)])
      if (ticket !== generation) return { status: 'cancelled' }
      return { status: 'success', data: { items, count } }
    } catch (error) {
      if (ticket !== generation || signal.aborted) return { status: 'cancelled' }
      active?.abort()
      if (error instanceof Error && error.name === 'AbortError') return { status: 'cancelled' }
      if (error instanceof Error && 'code' in error) {
        const code = error.code
        if (code === 'cancelled') return { status: 'cancelled' }
        if (code === 'forbidden' || code === 'invalid' || code === 'unavailable' || code === 'conflict' || code === 'rateLimit' || code === 'server') {
          return { status: 'error', error: { code, message: code } }
        }
      }
      return { status: 'error', error: { code: 'network', message: 'network' } }
    } finally {
      if (ticket === generation) active = undefined
    }
  }
  return { load, cancel }
}
