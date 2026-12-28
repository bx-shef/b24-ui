#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { servePlayDocument } from './test/smoke/playground-document.mjs'

const request = globalThis.fetch
globalThis.fetch = async () => Response.redirect('https://example.org/')
await assert.rejects(servePlayDocument, /Expected local Play HTML/)
globalThis.fetch = async () => new Response('{}')
await assert.rejects(servePlayDocument, /Expected local Play HTML/)
globalThis.fetch = async (url, options) => {
  assert.equal(url, 'http://127.0.0.1:3000/play/')
  assert.equal(options.redirect, 'error')
  return new Response('<main>Play</main>', {
    headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "object-src 'none'", 'set-cookie': 'test=1' }
  })
}
const document = await servePlayDocument()
globalThis.fetch = request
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
