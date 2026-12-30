import { readFileSync } from 'node:fs'
import { B24Hook } from '@bxshefby/b24jssdk'
import { connectDeals } from './provider.mjs'

async function check() {
  const { url, ids } = JSON.parse(readFileSync(0, 'utf8'))
  if (!/^https:\/\/b24-78941z\.bitrix24\.ru\/rest\/\d+\/[a-z0-9]+\/?$/i.test(url)
    || ids.length !== 5 || !ids.every(Number.isSafeInteger)) throw new Error('input')
  const client = B24Hook.fromWebhookUrl(url)
  const scope = { memberId: 'qa', install: 'hook', user: 'qa', context: 'fixture', dataset: 'crm.deal', revision: '1' }
  const source = connectDeals(client, {
    scope,
    baseScope: { logic: 'or', conditions: ids.map(value => ({ field: 'crm.deal.id', operator: '=', value })) },
    permissions: name => ({
      filterable: ['opportunity', 'id'].includes(name),
      displayable: name === 'id',
      sortable: name === 'id',
      editable: false
    }),
    operators: name => name === 'opportunity' ? ['>='] : name === 'id' ? ['='] : []
  })
  const signal = new AbortController().signal
  const query = {
    scope, applied: { logic: 'and', conditions: [{ field: 'crm.deal.opportunity', operator: '>=', value: 100 }] },
    select: [], sorting: [], pageIndex: 0, pageSize: 2
  }
  const first = await source.list(query, signal)
  const next = await source.list({ ...query, pageIndex: 1 }, signal)
  const count = await source.count(query, signal)
  if (first.length !== 2 || next.length !== 1 || count !== '3'
    || [...first, ...next].some((row, i) => Number(row.id) !== ids[i + 2])) throw new Error('result')
}

check().then(() => process.exit(0), (error) => {
  const codes = ['invalid', 'unavailable', 'network', 'forbidden', 'rateLimit', 'server', 'result', 'input']
  process.exit(2 + codes.indexOf(error?.code ?? error?.message))
})
