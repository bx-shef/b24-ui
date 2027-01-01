// Local decision only. No model, file writes, browser or network access.
import { readFileSync } from 'node:fs'

const patterns = new Set('accents call catalog company composer confirmation directory limits promo roles scenarios sidepanel voice record wizard viewer'.split(' '))
const gates = ['build', 'types', 'desktop', 'phone', 'actions', 'state', 'visual']

// Keys come from two reads of get-design-pattern, with the selected search id.
// Bind observations to the exact checklist, even if the product version did not change.
export function reviewArguments(snapshot, current, observations) {
  if (!patterns.has(snapshot?.id) || snapshot.id !== current?.id
    || !snapshot.version || snapshot.version !== current.version
    || !Array.isArray(snapshot.checks) || snapshot.checks.length !== 10
    || !snapshot.checks.every(c => typeof c === 'string' && c.trim())
    || JSON.stringify(snapshot.checks) !== JSON.stringify(current.checks)
    || !Array.isArray(observations)) return null
  const passed = []
  const failed = []
  for (const item of observations) {
    const n = item?.number
    if (!Number.isInteger(n) || n < 1 || n > 10 || passed.includes(n) || failed.includes(n)) return null
    if (item.status === 'passed') passed.push(n)
    else if (item.status === 'failed') failed.push(n)
    else return null
  }
  return passed.length + failed.length ? { pattern: snapshot.id, passed, failed } : null
}

// Compare the same actions across viewports and revisions. Dropping a
// failed action or supplying a geometry-only report cannot clear the gate.
function checks(entriesBySize, kind) {
  const statuses = kind === 'composition'
    ? ['pass', 'fail']
    : kind === 'label'
      ? ['readable', 'clipped', 'hidden', 'covered', 'mismatch', 'split-word']
      : ['visible', 'missing', 'empty', 'hidden']
  const failures = []
  let ids
  for (const size of ['desktop', 'phone']) {
    const entries = entriesBySize?.[size]
    if (!Array.isArray(entries) || (kind !== 'icon' && !entries.length)) return
    const seen = new Set()
    const contracts = []
    for (const entry of entries) {
      if (typeof entry?.id !== 'string' || !/^[a-z][a-z0-9_-]{0,63}$/.test(entry.id) || seen.has(entry.id)) return
      seen.add(entry.id)
      if (kind === 'composition') {
        if (!['group', 'inline-error', 'initial', 'disabled-help'].includes(entry.kind)) return
        contracts.push(entry.id + ':' + entry.kind)
      }
      if (!statuses.includes(entry.status)) return
      if (entry.status !== statuses[0]) failures.push(kind + ':' + size + ':' + entry.id)
    }
    const key = (kind === 'composition' ? contracts : [...seen]).sort().join(',')
    if (ids !== undefined && key !== ids) return
    ids = key
  }
  return { ids, failures }
}

// Each failure id denotes one reproducible check in one scenario, not a log line.
// A candidate improves on the last verified state only by removing failures.
export function decide({ mode, runs, allowed, unchanged }) {
  const stop = (reason, best = null) => ({ next: 'stop', reason, best })
  if (!['audit', 'repair', 'reproduce'].includes(mode) || !Array.isArray(runs) || !runs.length || runs.length > 4) return stop('invalid')
  if (mode === 'audit' && runs.length !== 1) return stop('invalid')
  if (unchanged === false || (mode !== 'audit' && unchanged !== true)) return stop('source-changed')
  let best = null
  let previous
  let actions
  for (const [index, run] of runs.entries()) {
    const labels = checks(run?.labels, 'label')
    const icons = checks(run?.icons, 'icon')
    const composition = run?.composition === undefined ? { ids: '', failures: [] } : checks(run.composition, 'composition')
    const keys = labels && icons && composition && labels.ids + '/' + icons.ids + '/' + composition.ids
    if (!keys || (actions && keys !== actions)) return stop('incomplete', best)
    actions = keys
    const failures = Array.isArray(run?.failures) ? [...run.failures, ...labels.failures, ...icons.failures, ...composition.failures] : null
    if (!gates.every(key => run?.[key] === true) || !Array.isArray(failures)
      || failures.some(id => typeof id !== 'string' || !id.trim()) || new Set(failures).size !== failures.length) return stop('incomplete', best)
    if (previous) {
      if (failures.some(id => !previous.includes(id))) return stop('regression', best)
      // The first failure in a run is the declared target of the next correction.
      if (!previous.length) return stop('invalid')
      if (failures.includes(previous[0])) return stop('repeated', failures.length < previous.length ? index : best)
    }
    best = index
    previous = failures
  }
  if (mode === 'audit') return stop('audit', best)
  if (!previous.length) return stop('verified', best)
  if (runs.length === 4) return stop('limit', best)
  if (allowed !== true) return stop('out-of-scope', best)
  return { next: 'edit', attempt: runs.length, best }
}

if (import.meta.main === undefined) throw new Error('Requires Node.js 24.2+')
if (import.meta.main) {
  try {
    const input = JSON.parse(readFileSync(0, 'utf8'))
    const decision = decide(input)
    const args = ['invalid', 'incomplete', 'source-changed'].includes(decision.reason)
      ? null
      : reviewArguments(input.snapshot, input.current, input.observations)
    console.log(JSON.stringify({ ...decision, review: args }))
  } catch {
    console.error('Invalid local cycle input')
    process.exitCode = 2
  }
}
