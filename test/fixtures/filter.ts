import type { FieldSchema, FilterSchema, FilterScope, Query } from '../../src/runtime/types/filter'

export const scope: FilterScope = { memberId: 'qa', install: 'demo', user: '1', context: 'pipeline-0', dataset: 'crm.deal', revision: '1' }
export function field(name: string, title: string, type: FieldSchema['type'], dataset = scope.dataset): FieldSchema {
  const flags = { filterable: true, sortable: true, displayable: true, editable: false }
  return {
    key: `${dataset}.${name}`, name, title, type, multiple: false,
    capabilities: flags, permissions: { ...flags }, operators: type === 'decimal' ? ['=', '>=', '<'] : ['=']
  }
}
export const schema: FilterSchema = {
  version: 1, datasetId: scope.dataset, revision: scope.revision,
  fields: [field('id', 'ID', 'integer'), field('title', 'Название', 'string'), field('opportunity', 'Сумма', 'decimal'), field('UF_CRM_QA_FLAG', 'Флаг', 'boolean')]
}
export const query: Query = {
  scope, applied: { logic: 'and', conditions: [{ field: 'crm.deal.opportunity', operator: '>=', value: '100' }] },
  select: ['crm.deal.title', 'crm.deal.opportunity'], sorting: [], pageIndex: 0, pageSize: 10
}
