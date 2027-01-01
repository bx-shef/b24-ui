import assert from 'node:assert/strict'
import { compareJourneys } from '../../skills/b24-ui-design-review/scripts/feedback.mjs'

const sample = (id, actions) => ({
  id, scenario: 'a'.repeat(64),
  runs: [1280, 768, 320, 390].map(width => ({
    width, actions, saved: true, cancelled: true, draft: true, context: true, keyboard: true, accessible: true, fits: true
  }))
})
const a = sample('page', 7)
const b = sample('panel', 5)
const c = sample('modal', 5)
const run = () => compareJourneys([a, b, c])
assert.equal(run().winner, null)
c.runs[0].actions = 4
assert.equal(run().winner, 'modal')
c.runs[1].actions = 6
assert.deepEqual(run().shortlist, ['panel', 'modal'])
c.runs[0].draft = false
assert.equal(run().winner, 'panel')
b.runs[1].keyboard = false
assert.equal(run().winner, 'page')
a.runs[3].context = false
assert.deepEqual(run().shortlist, [])
assert.throws(() => compareJourneys(Array(3).fill(a, 0, 1).fill(b, 1, 2)))
assert.throws(() => compareJourneys([a, a, c]))
assert.throws(() => compareJourneys([a, b, { ...c, scenario: 'b'.repeat(64) }]))
delete c.runs[1].fits
assert.throws(run)
c.runs.pop()
assert.throws(run)
