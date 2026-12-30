#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { constants, deflateSync } from 'node:zlib'
import { samePlayProject } from './test/smoke/playground-url.mjs'

const base = 'http://127.0.0.1:3000/play/#'
const pack = (doc, strategy) => deflateSync(doc, { level: 9, strategy }).toString('base64')
const doc = JSON.stringify({ 'App.vue': '<template>Пример abcd1234abcd5678abcd9pqr</template>'.repeat(30) })
const expected = new URL(base + pack(doc))
const alternate = base + pack(doc, constants.Z_FILTERED)
assert.notEqual(expected.href, alternate)
assert.ok(samePlayProject(expected, expected.href))
assert.ok(samePlayProject(expected, alternate))
assert.ok(!samePlayProject(expected, base + pack(doc + ' ')))
for (const other of ['https://example.com/play/', 'http://127.0.0.1:3000/other/', 'http://127.0.0.1:3000/play/?view=preview']) {
  assert.ok(!samePlayProject(expected, other + expected.hash))
}
for (const data of ['', 'bad', 'a'.repeat(48000), pack('a'.repeat(32001)), Buffer.concat([Buffer.from(pack(doc), 'base64'), Buffer.from([1])]).toString('base64')]) {
  assert.throws(() => samePlayProject(expected, base + data))
  assert.throws(() => samePlayProject(new URL(base + data), base + data))
}
JS
