import assert from 'node:assert/strict'
import { readFile, rm } from 'node:fs/promises'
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
      exercise: async page => ({ focus: await page.locator('button').isVisible() }),
      references: { phone }, allowed: true, unchanged: true, ...extra
    })
    dirs.push(report.directory)
    const raw = await readFile(join(report.directory, 'feedback.json'), 'utf8')
    assert.ok(!raw.includes('private-marker'))
    assert.deepEqual(JSON.parse(raw), report)
    return report
  }
  const first = await run([], 120)
  assert.equal(first.target, 'phone:visual')
  assert.equal(first.attempt, 1)
  assert.ok(first.views.phone.visual.bands.length)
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
  console.log('OK: visual feedback, action regression, stops, privacy, limit')
} finally {
  await browser.close()
  for (const dir of dirs) await rm(dir, { recursive: true })
}
