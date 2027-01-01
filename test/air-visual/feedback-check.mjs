import assert from 'node:assert/strict'
import { readFile, rm } from 'node:fs/promises'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { feedback } from '../../skills/b24-ui-design-review/scripts/feedback.mjs'

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || process.env.CHROME_PATH })
const dirs = []
try {
  const open = async (viewport, offset = 0) => {
    const page = await browser.newPage({ viewport })
    await page.route('**/*', route => route.fulfill({
      contentType: 'text/html',
      body: `<meta name="viewport" content="width=device-width"><button style="margin-top:${offset}px">private-marker</button>`
    }))
    await page.goto('http://127.0.0.1:4173/')
    return page
  }
  const target = await open({ width: 390, height: 844 })
  const phone = await target.screenshot()
  await target.close()
  async function run(history, offset, extra = {}) {
    const report = await feedback({
      browser, history, open: viewport => open(viewport, offset),
      exercise: async page => ({ focus: await page.locator('button').first().isVisible() }),
      references: { phone }, allowed: true, unchanged: true, ...extra
    })
    dirs.push(report.directory)
    const raw = await readFile(join(report.directory, 'feedback.json'), 'utf8')
    assert.ok(!raw.includes('private-marker'))
    assert.deepEqual(JSON.parse(raw), report)
    return report
  }
  const revision = 'a'.repeat(64)
  const review = await run([], 0, { references: {}, revision })
  const probe = async page => ({ offset: await page.locator('button').first().evaluate(el => el.offsetTop < 40) })
  const options = { references: {}, revision, review, probe }
  const evidence = await run([], 100, options)
  assert.equal(evidence.next, 'edit')
  assert.equal(evidence.attempt, 1)
  assert.equal((await run([], 0, options)).reason, 'incomplete')
  assert.equal((await run([], 100, { ...options, revision: 'b'.repeat(64) })).reason, 'incomplete')
  assert.equal((await run([review], 100, options)).reason, 'incomplete')
  assert.equal((await run([evidence], 0, { references: {} })).reason, 'incomplete')
  assert.equal((await run([evidence], 0, { references: {}, revision: 'b'.repeat(64), probe })).reason, 'review')
  for (const rev of [undefined, revision]) {
    assert.equal((await run([evidence], 0, { references: {}, revision: rev, probe })).reason, 'incomplete')
  }
  assert.equal((await run([], 100, { ...options, exercise: () => ({ focus: true }) })).reason, 'incomplete')
  const visualProbe = async page => ({ aligned: await page.locator('button').first().evaluate(el => el.offsetTop <= 8) })
  const visualReview = await run([], 0, { revision, threshold: 1 })
  assert.equal(visualReview.reason, 'review')
  const shifted = await run([], 6, { review: visualReview, revision, probe: visualProbe, threshold: 1 })
  assert.ok(shifted.views.phone.visual.f1 > 1 && shifted.views.phone.visual.f1 < 99)
  assert.equal(shifted.views.phone.probes.aligned, false)
  assert.equal(shifted.incomplete, 'history')
  const first = await run([], 120)
  assert.equal(first.target, 'phone:visual')
  assert.equal(first.attempt, 1)
  assert.ok(first.views.phone.visual.bands.length)
  assert.equal((await run([null], 0)).incomplete, 'history')
  const fewer = { ...first, failures: ['desktop:action:one', 'phone:action:two'], target: 'desktop:action:one' }
  assert.equal((await run([null, { ...fewer, attempt: 2 }], 0)).incomplete, 'history')
  const clipped = count => async (viewport) => {
    const page = await open(viewport)
    await page.setContent('<button style="width:35px;overflow:hidden;white-space:nowrap">Very long action</button>'.repeat(count))
    return page
  }
  const one = await run([], 0, { open: clipped(1), references: {} })
  assert.equal(one.failures.length, 2)
  const two = await run([one], 0, { open: clipped(2), references: {} })
  assert.equal(two.failures.length, 4)
  assert.equal(two.reason, 'regression')
  const fixed = await run([first], 0)
  assert.equal(fixed.reason, 'review')
  assert.equal(fixed.views.phone.visual.f1, 100)
  assert.equal((await run([first], 120)).reason, 'repeated')
  assert.equal((await run([first], 0, { threshold: 85 })).reason, 'incomplete')
  assert.equal((await run([first], 0, { exercise: () => ({ focus: false }) })).reason, 'regression')
  assert.equal((await run([], 120, { allowed: false })).reason, 'audit')
  assert.equal((await run([], 120, { unchanged: false })).reason, 'source-changed')
  assert.equal((await run([], 0, { references: { desktop: phone } })).reason, 'incomplete')
  assert.equal((await run([], 0, { exercise: () => ({}) })).reason, 'incomplete')
  function failedAction() {
    throw new Error('private-marker')
  }
  assert.equal((await run([], 0, { exercise: failedAction })).reason, 'incomplete')
  assert.equal((await run([], 0, { exercise: () => ({ focus: 'private-marker' }) })).reason, 'incomplete')
  const history = []
  for (let i = 0; i < 4; i++) {
    const turn = await run(history, 0, { references: {}, exercise: (_page, size) => Object.fromEntries(
      [0, 1, 2, 3].map(n => ['check-' + n, size === 'phone' || n < i])
    ) })
    if (i === 3) assert.equal(turn.reason, 'limit')
    else assert.equal(turn.attempt, i + 1)
    history.push(turn)
  }
  let contacts = 0
  const listen = async (handler) => {
    const server = createServer(handler)
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
    return server
  }
  const origin = server => 'http://127.0.0.1:' + server.address().port
  const other = await listen((_, res) => {
    contacts++
    res.end()
  })
  const server = await listen((req, res) => {
    if (req.url === '/redirect') res.writeHead(302, { Location: origin(other) })
    else res.writeHead(req.url === '/error' ? 500 : 200, { 'Content-Type': 'text/html' })
    res.end('<button>OK</button>' + (req.url === '/popup' ? '<script>window.open("' + origin(other) + '")</script>' : ''))
  })
  try {
    const contexts = browser.contexts().length
    for (const path of ['/', '/redirect', '/error', '/popup']) {
      const row = await run([], 0, { open: undefined, address: origin(server) + path, references: {} })
      assert.equal(row.reason, path === '/' ? 'review' : 'incomplete')
      assert.equal(browser.contexts().length, contexts)
    }
    assert.equal(contacts, 0)
  } finally {
    server.close()
    other.close()
  }
  console.log('OK: visual feedback, action regression, stops, privacy, limit')
} finally {
  await browser.close()
  for (const dir of dirs) await rm(dir, { recursive: true })
}
