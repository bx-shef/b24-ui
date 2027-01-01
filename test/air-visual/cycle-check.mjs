// Node 24.2+. Exercise the installed helper and the two real tool handlers.
// Replace Nuxt registration and runtime metadata only, using a loopback transport.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { registerHooks } from 'node:module'
import { buildAir } from '../../docs/utils/buildAir.ts'
import { decide, reviewArguments } from '../../skills/b24-ui-design-review/scripts/cycle.mjs'

const labels = (status = 'readable') => ({ desktop: [{ id: 'save', status: 'readable' }], phone: [{ id: 'save', status }] })
const icons = (status = 'visible') => ({ desktop: [{ id: 'plus', status: 'visible' }], phone: [{ id: 'plus', status }] })
const ok = { icons: icons(), labels: labels(), build: true, types: true, desktop: true, phone: true, actions: true, state: true, visual: true }
const run = (...failures) => ({ ...ok, failures })
const base = run('tap', 'caption', 'focus')
const input = { mode: 'repair', allowed: true, unchanged: true, runs: [base] }
assert.equal(decide(input).attempt, 1)
assert.equal(decide({ ...input, mode: 'audit' }).reason, 'audit')
assert.equal(decide({ ...input, allowed: false }).reason, 'out-of-scope')
assert.equal(decide({ ...input, unchanged: false }).reason, 'source-changed')
assert.equal(decide({ ...input, runs: [base, run('focus')] }).attempt, 2)
assert.equal(decide({ ...input, runs: [base, run()] }).reason, 'verified')
assert.equal(decide({ ...input, runs: [base, run('focus', 'tap', 'caption')] }).reason, 'repeated')
assert.equal(decide({ ...input, runs: [base, run('tap')] }).reason, 'repeated')
assert.equal(decide({ ...input, runs: [base, run('tap')] }).best, 1)
assert.equal(decide({ ...input, runs: [base, base] }).best, 0)
assert.equal(decide({ ...input, runs: [base, run('new')] }).reason, 'regression')
const third = [base, run('caption', 'focus'), run('focus')]
assert.equal(decide({ ...input, runs: third }).attempt, 3)
assert.equal(decide({ ...input, runs: [...third, run()] }).reason, 'verified')
assert.equal(decide({ ...input, runs: [run('a', 'b', 'c', 'd'), run('b', 'c', 'd'), run('c', 'd'), run('d')] }).reason, 'limit')
for (const pattern of buildAir('skills/b24-ui-air/references').patterns) {
  const snapshot = { ...pattern, version: '1' }
  assert.equal(reviewArguments(snapshot, snapshot, [{ number: 1, status: 'passed' }])?.pattern, pattern.id)
}
for (const key of Object.keys(ok)) {
  assert.deepEqual(decide({ ...input, runs: [base, { ...run(), [key]: false }] }), { next: 'stop', reason: 'incomplete', best: 0 })
}

const none = { ...run(), icons: { desktop: [], phone: [] } }
assert.equal(decide({ ...input, runs: [none] }).reason, 'verified')
assert.equal(decide({ ...input, runs: [{ ...run(), labels: labels('split-word') }] }).next, 'edit')
for (const status of ['missing', 'empty', 'hidden']) {
  const broken = { ...run(), icons: icons(status) }
  assert.equal(decide({ ...input, runs: [broken] }).next, 'edit')
  assert.equal(decide({ ...input, runs: [broken, none] }).reason, 'incomplete')
  assert.equal(decide({ ...input, runs: [broken, run()] }).reason, 'verified')
}
for (const invalid of [undefined, icons('unknown'), { ...icons(), desktop: [] }, { ...icons(), phone: [] }]) {
  assert.equal(decide({ ...input, runs: [{ ...run(), icons: invalid }] }).reason, 'incomplete')
}
const clipped = { ...run(), labels: labels('clipped') }
assert.equal(decide({ ...input, runs: [clipped] }).next, 'edit')
assert.equal(decide({ ...input, runs: [clipped, run()] }).reason, 'verified')
assert.equal(decide({ ...input, runs: [base, clipped] }).reason, 'regression')
for (const invalid of [undefined, {}, labels('unknown'), { ...labels(), phone: [] }, { ...labels(), desktop: [{ id: 'other', status: 'readable' }] }]) {
  assert.equal(decide({ ...input, runs: [{ ...run(), labels: invalid }] }).reason, 'incomplete')
}
const switched = { desktop: [{ id: 'other', status: 'readable' }], phone: [{ id: 'other', status: 'readable' }] }
assert.equal(decide({ ...input, runs: [clipped, { ...run(), labels: switched }] }).reason, 'incomplete')

const library = buildAir('skills/b24-ui-air/references')
globalThis.useRuntimeConfig = () => ({ airLibrary: JSON.stringify(library) })
const hooks = registerHooks({
  resolve(specifier, context, next) {
    const stub = {
      '@nuxtjs/mcp-toolkit/server': 'export const defineMcpTool = tool => tool',
      '~~/server/utils/knowledge': 'export const uiMeta = () => ({ version: "test" })'
    }[specifier]
    if (stub) return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(stub) }
    if (specifier.startsWith('~~/')) return next(new URL('../../docs/' + specifier.slice(3) + '.ts', import.meta.url).href, context)
    return next(specifier, context)
  }
})
// Resolve Nuxt server files at runtime in the docs alias scope. The root
// TypeScript project excludes docs and has a different meaning for ~~.
const loadTool = name => import(new URL('../../docs/server/mcp/tools/' + name + '.ts', import.meta.url).href)
const { default: get } = await loadTool('b24-ui-get-design-pattern')
const { default: review } = await loadTool('b24-ui-review-interface')
hooks.deregister()
for (const { id } of library.patterns) {
  const result = await get.handler({ pattern: id }, { requestId: 1 })
  assert.equal(result.review.maxCorrections, 2)
  assert.equal(result.checks.length, 10)
  const measured = await review.handler({ pattern: id, passed: [2], failed: [6] })
  if (id === 'company' || id === 'sidepanel') {
    assert(result.review.steps.some(step => step.includes('sidepanel')))
    assert.equal(measured.followUp.length, 9)
    assert(!measured.followUp.some(item => item.number === 2))
    assert.equal(measured.followUp.find(item => item.number === 6).action, 'repair-and-recheck')
    assert.equal(measured.followUp[0].action, 'measure')
    assert.equal(measured.checks[0].status, 'untested')
  } else {
    assert(!('followUp' in measured))
  }
  const current = { id, ...result }
  assert(reviewArguments(current, current, [{ number: 1, status: 'passed' }]))
  assert(!('review' in await get.handler({ pattern: id }, {})))
}
const pattern = 'company'
const read = async () => ({ id: pattern, ...await get.handler({ pattern }, { requestId: 1 }) })
const snapshot = await read()
const current = await read()
const marker = 'PRIVATE_TEST_DATA'
const observations = [{ number: 10, status: 'failed', error: marker }]
const local = { ...input, snapshot, current, observations, source: marker, screenshot: marker, url: marker }
const project = data => JSON.parse(execFileSync(process.execPath, ['skills/b24-ui-design-review/scripts/cycle.mjs'], { input: JSON.stringify(data), encoding: 'utf8' }))
for (const mode of ['repair', 'reproduce']) {
  assert.deepEqual(project({ ...local, mode, unchanged: false, runs: [base, run()] }), {
    next: 'stop', reason: 'source-changed', best: null, review: null
  })
}
assert.equal(project({ ...local, current: null }).review, null)
assert.equal(project({ ...local, current: { ...current, version: 'changed' } }).review, null)
assert.equal(project({ ...local, current: { ...current, checks: current.checks.toReversed() } }).review, null)
assert.equal(project({ ...local, observations: [...observations, ...observations] }).review, null)
assert.equal(project({ ...local, observations: [{ number: 11, status: 'failed' }] }).review, null)
assert.equal(project({ ...local, current: { ...current, id: marker }, snapshot: { ...snapshot, id: marker } }).review, null)
assert(!review.inputSchema.safeParse({ pattern, source: marker }).success)
assert(!review.inputSchema.safeParse({ pattern, passed: [0] }).success)

const messages = []
const server = createServer(async (req, res) => {
  let body = ''
  for await (const chunk of req) body += chunk
  messages.push({ path: req.url, headers: req.headers, body })
  const args = review.inputSchema.parse(JSON.parse(body).params.arguments)
  res.end(JSON.stringify(await review.handler(args)))
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
try {
  for (const status of ['failed', 'passed']) {
    const success = status === 'passed'
    const decision = project({ ...local, runs: success ? [base, run()] : [base], observations: [{ ...observations[0], status }] })
    const request = { jsonrpc: '2.0', id: messages.length + 1, method: 'tools/call', params: { name: current.review.tool, arguments: decision.review } }
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/mcp/', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(request)
    })
    const { checks } = await response.json()
    assert.equal(checks[9].status, status)
    assert.equal(checks.filter(c => c.status === 'untested').length, 9)
    const captured = JSON.parse(messages.at(-1).body)
    assert.deepEqual(captured.params, {
      name: 'b24-ui-review-interface',
      arguments: { pattern, passed: success ? [10] : [], failed: success ? [] : [10] }
    })
  }
  assert.equal(messages.length, 2)
  assert(!JSON.stringify(messages).includes(marker))
  console.log('OK: cycle decisions, Air patterns, strict inputs, two local review calls, nine untested each')
} finally {
  server.close()
}
