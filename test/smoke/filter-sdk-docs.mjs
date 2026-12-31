// node test/smoke/filter-sdk-docs.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

const page = readFileSync(new URL('../../docs/content/docs/2.components/filter-panel.md', import.meta.url), 'utf8')
const recipe = page.split('{#sdk}')[1].split('{#columns}')[0]
assert.doesNotMatch(recipe, /tools\/filter-sdk|qa590|connectDeals/)
const source = recipe.split('```ts [app/services/deals.ts]\n')[1].split('\n```')[0]
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext }
})
const code = Buffer.from(outputText).toString('base64')
const { listDeals } = await import(`data:text/javascript;base64,${code}`)
const condition = { field: 'deal.amount', operator: '>=', value: 0 }
const snapshot = { search: ' Сервис ', applied: { logic: 'and', conditions: [condition] } }
const { signal } = new AbortController()
const requests = []
let count = 51
let success = true
function make(request) {
  requests.push(request)
  return {
    isSuccess: success,
    getData: () => ({ result: { items: [] } }),
    getTotal: () => count,
    isMore: () => false
  }
}
const client = { actions: { v2: { call: { make } } } }
const load = applied => listDeals(client, { ...snapshot, applied }, 50, false, signal)
assert.deepEqual(await load(snapshot.applied), { items: [], more: false, total: 51 })
assert.equal(requests[0].signal, signal)
assert.equal(requests[0].method, 'crm.item.list')
assert.deepEqual(requests[0].params, {
  entityTypeId: 2,
  select: ['id', 'title', 'opportunity', 'currencyId'],
  order: { id: 'ASC' },
  filter: { '%title': 'Сервис', '>=opportunity': 0 },
  start: 50
})
for (const invalid of [
  { logic: 'or', conditions: [] },
  { logic: 'and', conditions: [condition, condition] },
  ...[snapshot.applied, { field: 'deal.other' }, { operator: '<' }, { value: NaN }, { value: '0' }]
    .map(item => ({ logic: 'and', conditions: ['conditions' in item ? item : { ...condition, ...item }] }))
]) {
  await assert.rejects(load(invalid), /Unsupported/)
}
assert.equal(requests.length, 1)
count = 0
assert.equal((await load(snapshot.applied)).total, null)
success = false
await assert.rejects(load(snapshot.applied), /CRM list failed/)
