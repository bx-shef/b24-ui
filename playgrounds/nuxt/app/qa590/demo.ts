import type { FilterScope } from '../../../../src/runtime/types/filter'
import type { SdkReads } from './source'
import { mockRest } from './mock.mjs'
import { createCrmSource } from './source'

export function demoSdk(rest: ReturnType<typeof mockRest>): SdkReads {
  const reply = (data: unknown) => ({ isSuccess: true, getData: () => data, getErrors: () => [] })
  return {
    crmSegment: (id, ids) => new Map([[2, 'deal'], [3, 'contact'], [4, 'company']]).get(id) ?? (ids?.has(id) ? 'smartprocess' + id : undefined),
    crmReadVersion(id, op, paths, ids) {
      const path = paths['/crm.' + this.crmSegment(id, ids) + '.' + op]
      return path && typeof path === 'object' && Object.hasOwn(path, 'post') ? 'v3' : undefined
    },
    actions: {
      v3: {
        call: { make: async ({ method, params, signal }) => reply(await rest.call(method, params, signal)) },
        aggregate: { make: async ({ method, params, select }) => reply((await rest.call(method, { ...params, select })).result) }
      }
    }
  }
}

export const dealScope: FilterScope = { memberId: 'qa', install: 'local', user: 'demo', context: 'funnel-0', dataset: 'crm.deal', revision: '1' }
export function dealSource(sdk: SdkReads) {
  return createCrmSource(sdk, {
    entity: 2, scope: dealScope,
    baseScope: { logic: 'and', conditions: [{ field: 'crm.deal.categoryId', operator: '=', value: 0 }] },
    permissions: () => ({ filterable: true, sortable: true, displayable: true, editable: false }),
    operators: () => ['=', '>', '>=', '<', '<=']
  })
}
export function demoSource(mode: string, search?: string) {
  return dealSource(demoSdk(mockRest({ search, latency: 120, aggregate: mode !== 'unknown', fault: mode === 'denied' ? '403' : undefined })))
}
