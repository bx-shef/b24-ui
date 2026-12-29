import { createServer, request } from 'node:http'
import { once } from 'node:events'
import { expect, it } from 'vitest'
import { createFilterStorage, resolveFilterView } from '../../src/runtime/utils/filterStorage'
import type { AsyncFilterStorage, ViewState } from '../../src/runtime/utils/filterStorage'
import { query, scope } from '../fixtures/filter'

const view: ViewState = {
  snapshot: { applied: query.applied, visibleFields: query.select, search: 'test' },
  sorting: query.sorting,
  pageSize: 20
}

function client(port: number): AsyncFilterStorage {
  const revisions = new Map<string, string>()
  function send(key: string, method: 'GET' | 'PUT' | 'DELETE', raw?: string) {
    return new Promise<string | null>((resolve, reject) => {
      const headers = method === 'GET' ? {} : { 'If-Match': revisions.get(key) ?? '"0"' }
      const req = request({ hostname: '127.0.0.1', port, path: '/' + encodeURIComponent(key), method, headers }, (res) => {
        let body = ''
        res.setEncoding('utf8')
        res.on('data', chunk => body += chunk)
        res.on('error', reject)
        res.on('end', () => {
          if (res.statusCode === 412) return reject(new Error('conflict'))
          if (res.statusCode !== 200 || !res.headers.etag) return reject(new Error('transport'))
          revisions.set(key, res.headers.etag)
          resolve(body || null)
        })
      })
      req.on('error', reject)
      req.end(raw)
    })
  }
  return {
    getItem: key => send(key, 'GET'),
    async setItem(key, value) { await send(key, 'PUT', value) },
    async removeItem(key) { await send(key, 'DELETE') }
  }
}

it('round-trips over HTTP and rejects stale writes and deletes from another session', async () => {
  const records = new Map<string, { revision: number, body: string }>()
  const server = createServer((req, res) => {
    const key = req.url!
    let body = ''
    req.setEncoding('utf8')
    req.on('data', chunk => body += chunk)
    req.on('end', () => {
      let record = records.get(key) ?? { revision: 0, body: '' }
      if (req.method !== 'GET') {
        if (req.headers['if-match'] !== '"' + record.revision + '"') {
          res.writeHead(412).end()
          return
        }
        record = { revision: record.revision + 1, body }
        records.set(key, record)
      }
      res.setHeader('ETag', '"' + record.revision + '"')
      res.end(record.body)
    })
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Missing port')
    const a = createFilterStorage(client(address.port))
    const b = createFilterStorage(client(address.port))
    await a.view.save(scope, 'a', view)
    expect(await b.view.load(scope, 'a')).toEqual(view)
    for (const key of Object.keys(scope)) {
      expect(await b.view.load({ ...scope, [key]: 'other' }, 'a')).toBeNull()
    }
    expect(await b.view.load(scope, 'b')).toBeNull()
    expect(await b.layout.load(scope, 'a')).toBeNull()
    const changed = { ...view, pageSize: 50 }
    await a.view.save(scope, 'a', changed)
    await expect(b.view.save(scope, 'a', view)).rejects.toThrow('conflict')
    await expect(b.view.clear(scope, 'a')).rejects.toThrow('conflict')
    expect(await b.view.load(scope, 'a')).toEqual(changed)
    await b.view.clear(scope, 'a')
    await expect(a.view.save(scope, 'a', view)).rejects.toThrow('conflict')
    expect(await a.view.load(scope, 'a')).toBeNull()
  } finally {
    const closed = once(server, 'close')
    server.close()
    server.closeAllConnections()
    await closed
  }
})

it('queues only concurrent asynchronous writes by key, preserving the submitted snapshot after a failure', async () => {
  const calls: string[] = []
  let fail!: (error: Error) => void
  const first = new Promise<void>((_, reject) => {
    fail = reject
  })
  const store = createFilterStorage({
    async getItem() { return null },
    async setItem(_, raw) {
      calls.push(String(JSON.parse(raw).value.pageSize))
      if (calls.length === 1) await first
    },
    async removeItem() { calls.push('clear') }
  })
  const start = store.view.save(scope, 'a', view)
  const next = { ...view, pageSize: 30 }
  const save = store.view.save(scope, 'a', next)
  next.pageSize = 40
  const clear = store.view.clear(scope, 'a')
  await store.view.save(scope, 'b', next)
  expect(calls).toEqual(['20', '40'])
  fail(new Error('offline'))
  await expect(start).rejects.toThrow('offline')
  await Promise.all([save, clear])
  expect(calls).toEqual(['20', '40', '30', 'clear'])
})

it('keeps synchronous writes immediate and rejects incompatible records without falling back to a broader view', async () => {
  const data = new Map<string, string>()
  const sync = createFilterStorage({
    getItem: key => data.get(key) ?? null,
    setItem: (key, raw) => data.set(key, raw),
    removeItem: key => data.delete(key)
  })
  const writes = [sync.view.save(scope, 'a', view), sync.view.clear(scope, 'a')]
  expect(data.size).toBe(0)
  await Promise.all(writes)
  for (const record of [
    { version: 42, value: view },
    { version: 1, value: { ...view, restriction: query.applied } }
  ]) {
    const store = createFilterStorage({
      async getItem() { return JSON.stringify(record) },
      async setItem() { throw new Error('unexpected write') },
      async removeItem() { throw new Error('unexpected clear') }
    })
    await expect(resolveFilterView({
      load: () => store.view.load(scope, 'a'),
      defaults: { ...view, snapshot: { ...view.snapshot, applied: { logic: 'and', conditions: [] } } }
    })).rejects.toThrow('invalid')
  }
})

it('requires explicit recovery when a browser view exists under another schema revision', async () => {
  const store = createFilterStorage(localStorage)
  const changed = { ...scope, revision: 'new' }
  const id = 'schema-test'
  try {
    await store.view.save(scope, id, view)
    await expect(store.view.load(changed, id)).rejects.toThrow('schema-changed')
    expect(await store.view.load({ ...changed, user: 'other' }, id)).toBeNull()
    await store.view.save(changed, id, view)
    expect(await store.view.load(changed, id)).toEqual(view)
  } finally {
    await store.view.clear(scope, id)
    await store.view.clear(changed, id)
  }
})
