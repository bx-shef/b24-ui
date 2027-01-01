// Local, read-only Playwright adapter. Only the calling agent can edit a source.
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { scanPage } from './scan.mjs'

const sizes = { desktop: [1280, 832], phone: [390, 844] }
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

function decision(history, current, allowed, unchanged) {
  const stop = reason => ({ next: 'stop', reason })
  if (current.incomplete) return stop('incomplete')
  if (!allowed) return stop('audit')
  if (!unchanged) return stop('source-changed')
  const last = history.at(-1)
  if (last) {
    if (last.next !== 'edit' || last.attempt !== history.length || last.contract !== current.contract) return stop('incomplete')
    if (current.failures.some(id => !last.failures.includes(id))) return stop('regression')
    for (const key of Object.keys(sizes)) {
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

// open must return a fresh, caller-owned trusted local page. exercise returns
// stable public action IDs with boolean outcomes, never strings from the app.
export async function feedback({ browser, open, exercise, references = {}, threshold = 90, history = [], allowed = false, unchanged = false }) {
  const directory = await mkdtemp(join(tmpdir(), 'b24-feedback-'))
  const report = { directory, views: {}, failures: [] }
  const contract = [threshold]
  let phase = 'input'
  try {
    if (!Array.isArray(history) || history.length > 3 || !Number.isFinite(threshold) || threshold <= 0 || threshold > 100
      || Object.keys(references).some(key => !Object.hasOwn(sizes, key))) throw new Error('Invalid input')
    for (const [size, [width, height]] of Object.entries(sizes)) {
      phase = size + ':open'
      const page = await open({ width, height }, size)
      try {
        const url = new URL(page.url())
        if (url.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || url.username || url.password) throw new Error('Local only')
        phase = size + ':scan'
        const { frames, incomplete } = await scanPage(page, directory, size)
        if (incomplete || !frames.some(f => f.tested) || frames.some(f => f.viewport[2] !== width || f.viewport[3] !== height || f.dpr !== 1)) throw new Error('Incomplete scan')
        const findings = frames.flatMap(({ file, findings }) => findings.map(({ reason, area }) => ({ file, reason, area })))
        const view = { file: frames[0].file, findings }
        report.views[size] = view
        for (const { file, reason } of findings) report.failures.push(size + ':' + file + ':' + reason)
        const reference = references[size]
        if (reference !== undefined) {
          phase = size + ':reference'
          view.visual = await compare(browser, reference, await readFile(join(directory, view.file)), width, height)
        }
        phase = size + ':actions'
        const checks = Object.entries(await exercise(page, size))
        if (!checks.length || checks.some(([id, value]) => !/^[a-z][a-z0-9_-]{0,63}$/.test(id) || typeof value !== 'boolean')) throw new Error('Invalid checks')
        view.actions = Object.fromEntries(checks)
        for (const [id, ok] of checks) if (!ok) report.failures.push(size + ':action:' + id)
        contract.push(size, reference === undefined ? null : digest(reference), checks.map(([id]) => id).sort())
      } finally {
        await page.close()
      }
    }
    for (const [key, view] of Object.entries(report.views)) {
      if (view.visual?.f1 < threshold) report.failures.push(key + ':visual')
    }
    report.contract = digest(JSON.stringify(contract))
    phase = 'history'
    Object.assign(report, decision(history, report, allowed === true, unchanged === true))
  } catch {
    Object.assign(report, { next: 'stop', reason: 'incomplete', incomplete: phase })
  }
  await writeFile(join(directory, 'feedback.json'), JSON.stringify(report, null, 2), { flag: 'wx', mode: 0o600 })
  console.log(JSON.stringify(report))
  return report
}
