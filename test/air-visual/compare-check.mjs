import assert from 'node:assert/strict'
import { compareJourneys } from '../../skills/b24-ui-design-review/scripts/feedback.mjs'

const frame = () => ({ layout: { overflow: 0 }, findings: [], accessibility: { violations: [], incomplete: [] } })
const evidence = () => ({
  reason: 'audit', failures: [], scenario: 'b'.repeat(64), contract: 'c'.repeat(64),
  views: Object.fromEntries(['narrow', 'phone', 'tablet', 'desktop'].map(size => [size, {
    ...frame(), actions: { saved: true }, states: { changed: frame() }
  }]))
})
const sample = (id, actions) => ({
  report: evidence(),
  air: { components: ['B24Input'], exceptions: [], api: true, composition: true, hierarchy: true, density: true, actions: true, targets: true },
  id, scenario: 'a'.repeat(64),
  runs: [1280, 768, 320, 390].map(width => ({
    width, actions, saved: true, cancelled: true, draft: true, context: true, keyboard: true, accessible: true, fits: true
  }))
})
const a = sample('page', 7)
const b = sample('panel', 5)
const c = sample('modal', 5)
const run = () => compareJourneys([a, b, c], ['changed'])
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
assert.throws(() => compareJourneys(Array(3).fill(a, 0, 1).fill(b, 1, 2), ['changed']))
assert.throws(() => compareJourneys([a, a, c], ['changed']))
assert.throws(() => compareJourneys([a, b, { ...c, scenario: 'b'.repeat(64) }], ['changed']))
delete c.runs[1].fits
assert.doesNotThrow(run)
delete c.runs[1].saved
assert.throws(run)
c.runs.pop()
assert.throws(run)

const fast = sample('fast', 2)
const select = () => compareJourneys([sample('base', 8), sample('other', 7), fast], ['changed'])
assert.equal(select().winner, 'fast')
for (const mutate of [
  v => v.states.changed.findings.push({ reason: 'covered' }),
  v => v.states.changed.accessibility.incomplete.push(['contrast', 1]),
  v => v.states.changed.accessibility.violations.push(['contrast', 1]),
  (v) => { v.layout.overflow = 1 },
  (v) => { v.actions.saved = false }
]) {
  mutate(fast.report.views.phone)
  assert.notEqual(select().winner, 'fast')
  fast.report = evidence()
}
fast.air.components = []
assert.notEqual(select().winner, 'fast')
fast.air.components = ['B24Input']
fast.air.exceptions = [{ element: 'input' }]
assert.notEqual(select().winner, 'fast')
fast.air.exceptions = []
delete fast.report.views.tablet.layout.overflow
assert.throws(select)
fast.report = evidence()
delete fast.report.views.narrow.states.changed
assert.throws(select)
fast.report = evidence()
fast.report.failures.push('missed')
assert.notEqual(select().winner, 'fast')
assert.throws(() => compareJourneys([a, b, c]))
fast.report = evidence()
fast.report.contract = 'd'.repeat(64)
assert.throws(select)
fast.report = evidence()
fast.report.reason = undefined
fast.report.next = 'edit'
fast.report.failures.push('phone:action:hit')
assert.equal(select().winner, 'other')
fast.report.probeContract = 'a'.repeat(64)
assert.throws(select)
const toggles = [sample('one', 1), sample('two', 2), sample('three', 3)]
const choose = () => compareJourneys(toggles, ['changed'], 'autosave')
assert.throws(choose)
for (const v of toggles) {
  for (const view of Object.values(v.report.views)) Object.assign(view.actions, { changed: true, restored: true })
  for (const row of v.runs) {
    delete row.cancelled
    delete row.draft
    Object.assign(row, { changed: true, restored: true })
  }
}
assert.equal(choose().winner, 'one')
toggles[0].report.views.tablet.actions.restored = false
assert.equal(choose().winner, 'two')
for (const reason of ['regression', 'repeated', 'limit']) {
  fast.report = evidence()
  fast.report.reason = reason
  assert.equal(select().winner, 'other')
}
fast.report.reason = 'incomplete'
assert.throws(select)
