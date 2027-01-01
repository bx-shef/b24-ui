// Local, read-only Playwright adapter. Only the calling agent can edit a source.
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { guardContext, scanPage } from './scan.mjs'

const sizes = { desktop: [1280, 832], phone: [390, 844] }
const airSizes = { narrow: [320, 844], phone: sizes.phone, tablet: [768, 844], desktop: sizes.desktop }
const digest = bytes => createHash('sha256').update(bytes).digest('hex')

// Never send a reference to the page under test. Decode in a separate blank context.
async function compare(browser, reference, actual, width, height) {
  for (const png of [reference, actual]) {
    if (!Buffer.isBuffer(png) || png.length > 8388608 || png.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a'
      || png.readUInt32BE(16) !== width || png.readUInt32BE(20) !== height) throw new Error('Invalid PNG')
  }
  const page = await browser.newPage({ offline: true, serviceWorkers: 'block' })
  try {
    return await page.evaluate(async ({ data, w, h }) => {
      const canvas = new OffscreenCanvas(w, h)
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      const stride = w + 4
      async function mask(base64) {
        const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(base64), c => c.charCodeAt(0))], { type: 'image/png' }))
        ctx.fillStyle = 'white'
        ctx.fillRect(0, 0, w, h)
        ctx.drawImage(bitmap, 0, 0)
        bitmap.close()
        const pixels = ctx.getImageData(0, 0, w, h).data
        const bits = new Uint8Array(stride * (h + 4))
        const points = []
        for (let i = 0; i < w * h; i++) {
          const j = i * 4
          if (pixels[j] + pixels[j + 1] + pixels[j + 2] >= 525) continue
          const pos = (Math.floor(i / w) + 2) * stride + i % w + 2
          bits[pos] = 1
          points.push(pos)
        }
        return { bits, points }
      }
      const [target, current] = await Promise.all(data.map(mask))
      if (!target.points.length || !current.points.length) throw new Error('No contrast')
      const bands = Array.from({ length: Math.ceil(h / 64) }, (_, i) => ({ y: i * 64, missing: 0, extra: 0 }))
      function coverage(a, b, key) {
        let hits = 0
        outer: for (const point of a.points) {
          for (let dy = -2; dy <= 2; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
              if (b.bits[point + dy * stride + dx]) {
                hits++
                continue outer
              }
            }
          }
          bands[Math.floor((Math.floor(point / stride) - 2) / 64)][key]++
        }
        return hits / a.points.length
      }
      const p = coverage(current, target, 'extra')
      const r = coverage(target, current, 'missing')
      const f1 = Math.round(2000 * p * r / (p + r || 1)) / 10
      const count = row => row.missing + row.extra
      return { f1, bands: bands.filter(count).sort((a, b) => count(b) - count(a)).slice(0, 3) }
    }, { data: [reference, actual].map(png => png.toString('base64')), w: width, h: height })
  } finally {
    await page.close()
  }
}

function decision(history, current, allowed, unchanged, reopening = false) {
  const stop = reason => ({ next: 'stop', reason })
  if (current.incomplete) return stop('incomplete')
  if (!allowed) return stop('audit')
  if (!unchanged) return stop('source-changed')
  for (const [i, prior] of history.entries()) {
    if (prior?.next !== 'edit' || prior.attempt !== i + 1 || prior.contract !== current.contract
      || !Array.isArray(prior.failures) || !prior.failures.length || prior.target !== prior.failures[0]
      || !prior.failures.every(id => typeof id === 'string')) throw new Error('Invalid history')
    for (const size of Object.keys(current.views)) {
      const previous = prior.views?.[size]
      if (!previous || Boolean(previous.visual) !== Boolean(current.views[size].visual)
        || (previous.visual && !Number.isFinite(previous.visual.f1))) throw new Error('Invalid measurements')
    }
  }
  const last = history.at(-1)
  if (last) {
    const remaining = [...last.failures]
    for (const id of current.failures) {
      const index = remaining.indexOf(id)
      if (index < 0 && reopening && id.includes(':probe:')) continue
      if (index < 0) return stop('regression')
      remaining.splice(index, 1)
    }
    for (const key of Object.keys(current.views)) {
      const score = current.views[key].visual?.f1
      const old = last.views[key].visual?.f1
      if (score < old - 1) return stop('regression')
    }
    const prior = last.failures[0]
    if (current.failures.includes(prior)) {
      const size = prior.split(':')[0]
      if (prior !== size + ':visual' || current.views[size].visual.f1 <= last.views[size].visual.f1 + 1) return stop('repeated')
    }
  }
  // The caller still owes an independent build, type check and human-readable review.
  if (!current.failures.length) return stop('review')
  if (history.length >= 3) return stop('limit')
  return { next: 'edit', attempt: history.length + 1, target: current.failures[0] }
}

async function localPage(browser, viewport, address, ready, errors, axeSource) {
  const url = new URL(address)
  if (url.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    || url.username || url.password) throw new Error('Local only')
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block' })
  try {
    await guardContext(context, url, errors, true)
    if (axeSource) await context.addInitScript({ content: axeSource })
    const page = await context.newPage()
    context.on('page', () => errors.add('popup'))
    page.on('pageerror', () => errors.add('runtime'))
    page.on('requestfailed', () => errors.add('request'))
    page.on('console', msg => msg.type() === 'error' && errors.add('console'))
    page.setDefaultTimeout(10000)
    const response = await page.goto(url.href)
    if (!response?.ok()) throw new Error('Navigation')
    await ready?.(page)
    if (errors.size || page.url() !== url.href) throw new Error('Page not ready')
    return page
  } catch (error) {
    await context.close()
    throw error
  }
}

// Counts only. A small target is a review hint, not a WCAG verdict.
function layoutMetrics() {
  const targets = [...document.querySelectorAll('button,a[href],input,select,[role="button"],[role="combobox"]')]
    .filter(el => !el.matches(':disabled,[aria-disabled="true"]') && el.checkVisibility({ visibilityProperty: true }))
    .map(el => el.getBoundingClientRect()).filter(r => r.width && r.height)
  return {
    overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth),
    below44: targets.filter(r => Math.min(r.width, r.height) < 44).length,
    below24: targets.filter(r => Math.min(r.width, r.height) < 24).length
  }
}

async function accessibility() {
  const result = await window.axe.run(document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    resultTypes: ['violations', 'incomplete']
  })
  const summarize = rules => rules.map(({ id, nodes }) => {
    if (!/^[a-z0-9-]{1,64}$/.test(id) || !nodes.length || nodes.length > 5000) throw new Error('Invalid rule')
    return [id, nodes.length]
  })
  return { violations: summarize(result.violations), incomplete: summarize(result.incomplete) }
}

// Custom open is for trusted test fixtures with their own isolation and cleanup.
export async function feedback({ browser, address, ready, open, exercise, revision, review, probe, profile = 'default', states = [], axePath, references = {}, threshold = 90, history = [], allowed = false, unchanged = false }) {
  const directory = await mkdtemp(join(tmpdir(), 'b24-feedback-'))
  const report = { directory, views: {}, failures: [] }
  const air = profile === 'air'
  const dimensions = air ? airSizes : sizes
  const contract = [threshold, profile, states, Boolean(axePath), air ? digest(String(exercise)) : null]
  const probes = []
  let phase = 'input'
  try {
    if (!['default', 'air'].includes(profile) || (air && !axePath) || (axePath && open)
      || !Array.isArray(states) || states.length > 10 || states.some(id => typeof id !== 'string' || !/^[a-z][a-z0-9_-]{0,39}$/.test(id))
      || new Set(states).size !== states.length) throw new Error('Profile')
    if (!Array.isArray(history) || history.length > 3 || !Number.isFinite(threshold) || threshold <= 0 || threshold > 100
      || Object.keys(references).some(key => !Object.hasOwn(dimensions, key))) throw new Error('Invalid input')
    const axeSource = axePath ? await readFile(axePath, 'utf8') : null
    if (axePath && !axeSource) throw new Error('Missing axe')
    report.scenario = digest(JSON.stringify([String(exercise), String(ready), axeSource ? digest(axeSource) : null]))
    if (air && history.some(row => row?.scenario !== report.scenario)) throw new Error('Changed scenario')
    if (revision !== undefined) {
      if (typeof revision !== 'string' || !/^[a-f0-9]{64}$/.test(revision)) throw new Error('Revision')
      report.revision = revision
    }
    for (const [size, [width, height]] of Object.entries(dimensions)) {
      phase = size + ':open'
      const errors = new Set()
      const page = open
        ? await open({ width, height }, size)
        : await localPage(browser, { width, height }, address, ready, errors, axeSource)
      try {
        const url = new URL(page.url())
        if (url.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || url.username || url.password) throw new Error('Local only')
        phase = size + ':scan'
        const measure = async (prefix) => {
          if (page.url() !== url.href || errors.size) throw new Error('Unexpected route')
          const { frames, incomplete } = await scanPage(page, directory, prefix)
          if (incomplete || !frames.some(f => f.tested) || frames.some(f => f.viewport[2] !== width || f.viewport[3] !== height || f.dpr !== 1)) throw new Error('Incomplete scan')
          const findings = frames.flatMap(({ file, findings }) => findings.map(({ reason, area }) => ({ file, reason, area })))
          const snapshot = { file: frames[0].file, findings }
          for (const { file, reason } of findings) report.failures.push(size + ':' + file + ':' + reason)
          if (air) {
            snapshot.layout = await page.evaluate(layoutMetrics)
          }
          if (axePath) {
            snapshot.accessibility = await page.evaluate(accessibility)
            for (const [id, count] of snapshot.accessibility.violations) {
              for (let i = 0; i < count; i++) report.failures.push(prefix + ':axe:' + id)
            }
          }
          return snapshot
        }
        const view = await measure(size)
        report.views[size] = view
        const reference = references[size]
        if (reference !== undefined) {
          phase = size + ':reference'
          view.visual = await compare(browser, reference, await readFile(join(directory, view.file)), width, height)
        }
        phase = size + ':actions'
        if (probe) {
          const values = Object.entries(await probe(page, size))
          if (!values.length || values.some(([id, ok]) => !/^[a-z][a-z0-9_-]{0,63}$/.test(id) || typeof ok !== 'boolean')) throw new Error('Probe')
          view.probes = Object.fromEntries(values)
          probes.push([size, values.map(([id]) => id).sort()])
        }
        let index = 0
        let invalid = false
        const checkpoint = async (id) => {
          if (invalid || index >= states.length || states[index] !== id) {
            invalid = true
            throw new Error('Unexpected checkpoint')
          }
          invalid = true
          const snapshot = await measure(size + '-' + id)
          view.states ||= {}
          view.states[id] = snapshot
          index++
          invalid = false
        }
        const checks = Object.entries(await exercise(page, size, checkpoint))
        if (invalid || index !== states.length) throw new Error('Missing checkpoint')
        if (!checks.length || checks.some(([id, value]) => !/^[a-z][a-z0-9_-]{0,63}$/.test(id) || typeof value !== 'boolean')) throw new Error('Invalid checks')
        if (errors.size || page.url() !== url.href) throw new Error('Navigation or runtime error')
        view.actions = Object.fromEntries(checks)
        for (const [id, ok] of checks) if (!ok) report.failures.push(size + ':action:' + id)
        contract.push(size, reference === undefined ? null : digest(reference), checks.map(([id]) => id).sort())
      } finally {
        if (open) await page.close()
        else await page.context().close()
      }
    }
    for (const [key, view] of Object.entries(report.views)) {
      if (view.visual?.f1 < threshold) report.failures.push(key + ':visual')
    }
    // A repeated style issue must not hide an uncompleted user journey.
    if (air) {
      const priority = id => id.includes(':action:') ? 0 : id.includes(':axe:') ? 2 : 1
      report.failures.sort((a, b) => priority(a) - priority(b))
    }
    report.contract = digest(JSON.stringify(contract))
    phase = 'history'
    // A final review may discover a new issue. Reproduce it on the same
    // revision before writing. Never pass a terminal stop as an edit.
    if (probe) {
      report.probeContract = digest(JSON.stringify([probes, String(probe)]))
      const last = history.at(-1)
      if (review) {
        for (const [size, view] of Object.entries(report.views)) {
          const previous = review.views?.[size]
          if (!previous || (view.visual && !(view.visual.f1 >= previous.visual?.f1 - 1))) throw new Error('Changed review')
        }
        if (review.scenario !== report.scenario || last?.probeContract || !revision || review.revision !== revision || review.next !== 'stop'
          || review.reason !== 'review' || review.contract !== report.contract || review.failures?.length !== 0
          || review.chain !== digest(JSON.stringify(history)) || report.failures.length
          || decision(history, report, allowed === true, unchanged === true).reason !== 'review') throw new Error('Unverified review')
      } else if (!revision || revision === last?.revision || last?.scenario !== report.scenario || last?.probeContract !== report.probeContract) throw new Error('Missing review')
      for (const [key, view] of Object.entries(report.views)) {
        for (const [id, ok] of Object.entries(view.probes)) if (!ok) report.failures.push(key + ':probe:' + id)
      }
      if (review && !report.failures.length) throw new Error('No evidence')
    } else if (review || history.some(row => row?.probeContract)) throw new Error('Missing probe')
    report.chain = digest(JSON.stringify(history))
    const verdict = decision(history, report, allowed === true, unchanged === true, Boolean(review))
    Object.assign(report, verdict)
  } catch {
    Object.assign(report, { next: 'stop', reason: 'incomplete', incomplete: phase })
  }
  if (report.contract && !report.incomplete) {
    const regression = {
      version: 1, contract: report.contract, scenario: report.scenario, probe: report.probeContract || null,
      checks: [...new Set(report.failures)]
    }
    await writeFile(join(directory, 'regression.json'), JSON.stringify(regression, null, 2), { flag: 'wx', mode: 0o600 })
  }
  await writeFile(join(directory, 'feedback.json'), JSON.stringify(report, null, 2), { flag: 'wx', mode: 0o600 })
  console.log(JSON.stringify(report))
  return report
}

// Run the same trusted exercise. Never load code from a recorded failure.
export function checkRegression(record, result) {
  if (record?.version !== 1 || !result?.contract || result.incomplete
    || !result.scenario || record.scenario !== result.scenario
    || record.contract !== result.contract || record.probe !== (result.probeContract || null)
    || !Array.isArray(record.checks) || !Array.isArray(result.failures)) throw new Error('Incompatible regression')
  const remaining = result.failures.filter(id => record.checks.includes(id))
  const added = result.failures.filter(id => !record.checks.includes(id))
  return { pass: result.failures.length === 0 && ['review', 'audit'].includes(result.reason), remaining, added }
}

// Never infer approval from a browser run. Require the raw Air observations.
function auditJourney(variant, states) {
  const { report, air } = variant
  if (!report || report.incomplete || (!['review', 'audit', 'regression', 'repeated', 'limit'].includes(report.reason) && !(report.next === 'edit' && report.failures?.length))
    || !Array.isArray(report.failures) || !report.views || Object.keys(report.views).length !== 4
    || !air || !Array.isArray(air.components) || !Array.isArray(air.exceptions)) throw new Error('Missing Air evidence')
  const issues = new Set()
  if (report.failures.length || !['review', 'audit'].includes(report.reason)) issues.add('scanner')
  if (!air.components.length || Array.from(air.components).some(c => typeof c !== 'string' || !/^B24[A-Z]\w+$/.test(c))
    || Array.from(air.exceptions).some(e => !e?.element?.trim() || !e?.reason?.trim() || !e?.alternative?.trim())) issues.add('components')
  for (const key of ['api', 'composition', 'hierarchy', 'density', 'actions', 'targets']) {
    if (typeof air[key] !== 'boolean') throw new Error('Missing Air check')
    if (!air[key]) issues.add(key)
  }
  for (const [key, [width]] of Object.entries(airSizes)) {
    const view = report.views[key]
    if (!view || !view.states || JSON.stringify(Object.keys(view.states)) !== JSON.stringify(states)
      || !view.actions || !Object.keys(view.actions).length) throw new Error('Incomplete states')
    if (report.probeContract && (!view.probes || !Object.keys(view.probes).length || Object.values(view.probes).some(value => value !== true))) issues.add(width + '-probe')
    if (Object.values(view.actions).some(value => value !== true)) issues.add(width + '-actions')
    for (const shot of [view, ...Object.values(view.states)]) {
      const axe = shot?.accessibility
      if (!Array.isArray(shot?.findings) || !Number.isFinite(shot.layout?.overflow)
        || !Array.isArray(axe?.violations) || !Array.isArray(axe.incomplete)) throw new Error('Missing scan')
      if (shot.findings.length || shot.layout.overflow !== 0) issues.add(width + '-layout')
      if (axe.violations.length) issues.add(width + '-axe')
      if (axe.incomplete.length) issues.add(width + '-manual')
    }
  }
  return [...issues]
}

// Compare local observations only. Do not trade a lost edit for fewer actions.
export function compareJourneys(variants, states, mode = 'form') {
  if (!['form', 'autosave'].includes(mode)) throw new Error('Unknown mode')
  if (!Array.isArray(states) || !states.length || new Set(states).size !== states.length
    || Array.from(states).some(s => typeof s !== 'string' || !s)) throw new Error('Declare checkpoints')
  const widths = [320, 390, 768, 1280]
  const checks = ['saved', 'context', 'keyboard', 'accessible', 'fits',
    ...(mode === 'autosave' ? ['changed', 'restored'] : ['cancelled', 'draft'])]
  if (!Array.isArray(variants) || variants.length < 3 || new Set(variants.map(v => v?.id)).size !== variants.length
    || Array.from(variants).some(v => !/^[a-z][a-z0-9-]{0,39}$/.test(v?.id ?? '') || typeof v.id !== 'string'
      || typeof v.scenario !== 'string' || !/^[a-f0-9]{64}$/.test(v.scenario ?? '') || v.scenario !== variants[0].scenario
      || !['contract', 'scenario'].every(k => typeof v.report?.[k] === 'string' && /^[a-f0-9]{64}$/.test(v.report[k]) && v.report[k] === variants[0].report[k])
      || v.report.probeContract !== variants[0].report.probeContract
      || !Array.isArray(v.runs) || v.runs.length !== widths.length)) throw new Error('Incomparable journeys')
  const scores = variants.map((variant) => {
    const { id, runs } = variant
    const failures = auditJourney(variant, states).map(key => ({ key }))
    const actions = []
    for (const width of widths) {
      const row = runs.find(r => r?.width === width)
      if (!row || !Number.isSafeInteger(row.actions) || row.actions < 1) throw new Error('Missing observation')
      const size = Object.keys(airSizes).find(k => airSizes[k][0] === width)
      if (mode === 'autosave' && ['changed', 'saved', 'restored'].some(k => typeof variant.report.views[size].actions[k] !== 'boolean')) throw new Error('Missing autosave evidence')
      for (const key of checks) {
        if (['accessible', 'fits'].includes(key) && row[key] === undefined) continue
        if (typeof row[key] !== 'boolean') throw new Error('Missing check')
        if (!row[key]) failures.push({ width, key })
      }
      actions.push(row.actions)
    }
    return { id, actions, failures }
  })
  const safe = scores.filter(s => !s.failures.length)
  const best = safe.filter(a => !safe.some(b =>
    b.actions.every((n, i) => n <= a.actions[i]) && b.actions.some((n, i) => n < a.actions[i])))
  return { review: 'awaiting-expert-review', widths, scores, shortlist: best.map(s => s.id), winner: best.length === 1 ? best[0].id : null }
}
