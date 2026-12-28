#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { servePlayDocument } from './test/smoke/playground-document.mjs'

import { once } from 'node:events'
import { createServer } from 'node:http'

let mode = 'redirect'
const source = createServer((req, res) => {
  assert.equal(req.url, '/play/')
  if (mode === 'redirect') return res.writeHead(302, { location: '/other' }).end()
  if (mode === 'json') return res.end('{}')
  res.writeHead(200, {
    'content-type': 'text/html; charset=utf-8', 'content-security-policy': "object-src 'none'", 'set-cookie': 'test=1'
  }).end(mode === 'big' ? 'a'.repeat(1024 * 1024 + 1) : '<main>Play</main>')
})
source.listen(0, '127.0.0.1')
await once(source, 'listening')
source.unref()
const port = source.address().port
await assert.rejects(servePlayDocument(port), /Expected local Play HTML/)
mode = 'json'
await assert.rejects(servePlayDocument(port), /Expected local Play HTML/)
mode = 'big'
await assert.rejects(servePlayDocument(port), /Oversized Play HTML/)
mode = 'ok'
const document = await servePlayDocument(port)
source.close()
const request = fetch
try {
  assert.equal(new URL(document.url).hostname, '127.0.0.1')
  const response = await request(document.url, { redirect: 'error' })
  assert.equal(response.headers.get('content-security-policy'), "object-src 'none'")
  assert.equal(response.headers.get('set-cookie'), null)
  assert.equal(await response.text(), '<main>Play</main>')
  for (const suffix of ['?x=1', 'asset.js', '../']) {
    assert.equal((await request(document.url + suffix)).status, 404)
  }
  assert.equal((await request(document.url, { method: 'POST' })).status, 404)
} finally {
  document.close()
}
JS
