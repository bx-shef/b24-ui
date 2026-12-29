import { readFileSync } from 'node:fs'
import { B24Hook } from '@bxshefby/b24jssdk'
import { connectDeals } from './provider.mjs'
import { OperatorCodec } from '../../src/runtime/utils/operatorCodec.ts'

async function check() {
  const { url, ids, cases } = JSON.parse(readFileSync(0, 'utf8'))
  if (!/^https:\/\/b24-78941z\.bitrix24\.ru\/rest\/\d+\/[a-z0-9]+\/?$/i.test(url)
    || ids.length !== 5 || !ids.every(Number.isSafeInteger) || cases.length !== 9) throw new Error('input')
  const client = B24Hook.fromWebhookUrl(url)
  const scope = { memberId: 'qa', install: 'hook', user: 'qa', context: 'fixture', dataset: 'crm.deal', revision: '1' }
  const source = connectDeals(client, {
    scope,
    baseScope: { logic: 'or', conditions: ids.map(value => ({ field: 'crm.deal.id', operator: '=', value })) },
    permissions: name => ({
      filterable: ['id', 'contactsId', 'observersId', 'beginTime'].includes(name),
      displayable: name === 'id',
      sortable: name === 'id',
      editable: false
    }),
    operators: name => name === 'beginTime' ? ['=', '>=', '<'] : name === 'id' ? ['='] : ['in']
  })
  const signal = new AbortController().signal
  const { fields } = await source.getSchema('crm.deal', signal)
  for (const [name, op, value, expected] of cases) {
    const field = fields.find(f => f.name === name)
    if (!field) throw new Error('invalid')
    const condition = OperatorCodec.encode(field, op, value)
    const query = {
      scope, applied: { logic: 'and', conditions: [condition] },
      select: [], sorting: [], pageIndex: 0, pageSize: 10
    }
    const rows = await source.list(query, signal)
    const count = await source.count(query, signal)
    if (count !== String(expected.length) || rows.length !== expected.length
      || rows.some((row, index) => Number(row.id) !== expected[index])) throw new Error('result')
  }
}

check().then(() => process.exit(0), (error) => {
  const codes = ['invalid', 'unavailable', 'network', 'forbidden', 'rateLimit', 'server', 'result', 'input']
  process.exit(2 + codes.indexOf(error?.code ?? error?.message))
})
