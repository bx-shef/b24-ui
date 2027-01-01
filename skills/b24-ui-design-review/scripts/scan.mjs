import { realpathSync } from 'node:fs'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// Runs in the browser. No fixture names, application selectors or page text in the report.
function inspect() {
  const findings = []
  const box = r => [r.left, r.top, r.width, r.height].map(Math.round)
  const visible = el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    && el.getClientRects().length && !el.closest('[inert],[aria-hidden="true"]')
  const dialogs = [...document.querySelectorAll(':modal,[aria-modal="true"]')].filter(visible)
  const scope = dialogs.at(-1) || document.body
  const viewport = [0, 0, innerWidth, innerHeight]
  const width = document.documentElement.scrollWidth
  const available = document.documentElement.clientWidth
  if (width > available + 1) findings.push({ reason: 'overflow', area: viewport, expected: available, actual: width })
  const viewportContent = r => r.width && r.height && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  let content = false
  while (walker.nextNode()) {
    const node = walker.currentNode
    if (!node.data.trim() || !visible(node.parentElement)) continue
    range.selectNodeContents(node)
    if (viewportContent(range.getBoundingClientRect())) {
      content = true
      break
    }
  }
  if (!content && ![...scope.querySelectorAll('img,svg,canvas,video,input,textarea,select,button,iframe')].some(el =>
    visible(el) && viewportContent(el.getBoundingClientRect()))) {
    findings.push({ reason: 'empty', area: viewport, expected: 'visible content', actual: 'none detected' })
  }
  let tested = 0
  for (const el of scope.querySelectorAll('button,a[href],input,textarea,select,summary,[role="button"],[role="link"],[role="tab"],[role="menuitem"],[role="checkbox"],[role="switch"]')) {
    if (!visible(el) || el.matches(':disabled,[aria-disabled="true"]')) continue
    const r = el.getBoundingClientRect()
    if (!viewportContent(r)) continue
    let { left, top, right, bottom } = r
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const style = getComputedStyle(p)
      const b = p.getBoundingClientRect()
      if (style.overflowX !== 'visible') {
        left = Math.max(left, b.left + p.clientLeft)
        right = Math.min(right, b.left + p.clientLeft + p.clientWidth)
      }
      if (style.overflowY !== 'visible') {
        top = Math.max(top, b.top + p.clientTop)
        bottom = Math.min(bottom, b.top + p.clientTop + p.clientHeight)
      }
    }
    const misses = []
    let points = 0
    for (const [x, y] of [[0.5, 0.5], [0.12, 0.5], [0.88, 0.5], [0.5, 0.09], [0.5, 0.91]]) {
      const px = r.left + x * r.width
      const py = r.top + y * r.height
      if (px < Math.max(0, left) || py < Math.max(0, top) || px >= Math.min(innerWidth, right) || py >= Math.min(innerHeight, bottom)) continue
      points++
      const hit = document.elementFromPoint(px, py)
      if (!el.contains(hit) && !el.contains(hit?.control || null) && ![...el.labels || []].some(label => label.contains(hit))) {
        misses.push([Math.round(px), Math.round(py), hit?.localName || 'none'])
      }
    }
    if (!points) continue
    tested++
    const area = box(r)
    if (misses.length) findings.push({ reason: 'covered', area, expected: points, actual: points - misses.length, misses })
    if (el.matches('input,textarea,select')) continue
    for (const part of [el, ...el.querySelectorAll('*')]) {
      if (!part.textContent.trim() || !visible(part) || !part.clientWidth || !part.clientHeight) continue
      const style = getComputedStyle(part)
      const clipped = v => v === 'hidden' || v === 'clip'
      if ((clipped(style.overflowX) && part.scrollWidth > part.clientWidth + 1)
        || (clipped(style.overflowY) && part.scrollHeight > part.clientHeight + 1)) {
        findings.push({ reason: 'truncated', area, expected: [part.scrollWidth, part.scrollHeight], actual: [part.clientWidth, part.clientHeight] })
        break
      }
    }
  }
  return { viewport, dpr: devicePixelRatio, tested, findings }
}

async function settle(page) {
  await page.waitForLoadState('load', { timeout: 10000 })
  await page.waitForFunction(() => document.fonts.status === 'loaded'
    && ![...document.querySelectorAll('[aria-busy="true"],[role="progressbar"]:not([aria-valuenow]),progress:not([value])')].some(el => el.checkVisibility())
    && !document.getAnimations().some(a => a.playState === 'running' && Number.isFinite(a.effect?.getComputedTiming().endTime)), null, { timeout: 10000 })
  await page.evaluate(() => document.fonts.ready.then(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))))
}

// A scoped check for the actual action, independent of the reference rectangle.
// Expected copy is local only. Never infer it from the potentially shortened DOM.
export async function measureLabel(locator, id, expected) {
  if (typeof expected !== 'string' || !expected.trim()) return { id, status: 'unknown' }
  const status = await locator.evaluateAll(async (nodes, expected) => {
    if (nodes.length !== 1) return 'unknown'
    await document.fonts.ready
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))
    const control = nodes[0]
    if (!control.isConnected) return 'unknown'
    const labels = control.querySelectorAll('[data-slot="labelInner"]')
    if (labels.length > 1) return 'unknown'
    const label = labels[0] || control
    const normalize = text => text.replace(/\s+/g, ' ').trim()
    if (normalize(label.textContent) !== normalize(expected)) return 'mismatch'
    const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT)
    const range = document.createRange()
    const parts = []
    let offset = 0
    let seen = false
    while (walker.nextNode()) {
      const node = walker.currentNode
      parts.push({ node, offset })
      offset += node.length
      if (!node.nodeValue.trim()) continue
      const parent = node.parentElement
      if (!parent.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return 'hidden'
      const ink = getComputedStyle(parent)
      if (/(?:,|\/)\s*0(?:\.0+)?%?\)$/.test(ink.webkitTextFillColor || ink.color) && !/^rgb\(/.test(ink.webkitTextFillColor || ink.color)) return 'hidden'
      range.selectNodeContents(node)
      const rects = [...range.getClientRects()].filter(r => r.width && r.height)
      if (!rects.length) return 'hidden'
      for (const r of rects) {
        seen = true
        if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) return 'clipped'
        for (let el = parent; el && el !== document.body; el = el.parentElement) {
          const style = getComputedStyle(el)
          if (style.display === 'contents' || style.display === 'inline') continue
          const box = el.getBoundingClientRect()
          const x = box.left + el.clientLeft
          const y = box.top + el.clientTop
          if (style.overflowX !== 'visible' && (r.left < x - 1 || r.right > x + el.clientWidth + 1)) return 'clipped'
          if (style.overflowY !== 'visible' && (r.top < y - 1 || r.bottom > y + el.clientHeight + 1)) return 'clipped'
          // A teleported dialog escapes the document's scroll lock.
          if (style.position === 'fixed') break
        }
        for (const fraction of [0.08, 0.5, 0.92]) {
          const hit = document.elementFromPoint(r.left + r.width * fraction, r.top + r.height / 2)
          if (!control.contains(hit) || !hit.contains(parent)) return 'covered'
        }
      }
    }
    if (!seen) return 'hidden'
    // DOM Range and Segmenter use UTF-16 offsets. Keep words spanning inline nodes.
    const words = new Intl.Segmenter('und', { granularity: 'word' })
    for (const { index, segment, isWordLike } of words.segment(label.textContent)) {
      if (!isWordLike || !/[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}]/u.test(segment)) continue
      const end = index + segment.length
      let previous
      let previousNode
      for (const part of parts) {
        if (part.offset >= end) break
        if (part.offset + part.node.length <= index) continue
        range.setStart(part.node, Math.max(0, index - part.offset))
        range.setEnd(part.node, Math.min(part.node.length, end - part.offset))
        for (const rect of range.getClientRects()) {
          if (!rect.width || !rect.height) continue
          if (previous) {
            const dy = Math.abs(rect.top + rect.height / 2 - previous.top - previous.height / 2)
            // Same-node fragments share a font baseline. For different nodes
            // distinguish a line break from superscript on the same line.
            if (previousNode === part.node && dy > 1) return 'split-word'
            const block = getComputedStyle(part.node.parentElement).display === 'block'
            if ((rect.left < previous.right - 1 || block) && dy > Math.min(previous.height, rect.height) * 0.45) return 'split-word'
          }
          previous = rect
          previousNode = part.node
        }
      }
    }
    return 'readable'
  }, expected)
  return { id, status }
}

// Probe only a declared icon. No image bytes leave the local browser runner.
export async function measureIcon(locator, id) {
  const result = status => ({ id, status })
  let svg
  try {
    if (await locator.count() !== 1) return result('unknown')
    const icons = locator.locator('xpath=descendant-or-self::*[local-name()="svg" and not(ancestor::*[local-name()="svg"])]')
    const count = await icons.count()
    if (count !== 1) return result(count ? 'unknown' : 'missing')
    svg = await icons.elementHandle({ timeout: 3000 })
    const state = await svg.evaluate((el) => {
      if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return 'hidden'
      const r = el.getBoundingClientRect()
      if (!r.width || !r.height) return 'hidden'
      if (![...el.querySelectorAll('path,circle,ellipse,rect,line,polygon,polyline,use,text,image')]
        .some(n => !n.closest('defs,clipPath,mask,symbol,pattern'))) return 'empty'
    })
    if (state) return result(state)
    const clip = await svg.boundingBox()
    const page = locator.page()
    const viewport = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }))
    if (!clip || clip.x < 0 || clip.y < 0 || clip.x + clip.width > viewport.width || clip.y + clip.height > viewport.height) return result('unknown')
    const capture = () => page.screenshot({ clip, timeout: 5000, scale: 'css', caret: 'hide' })
    const before = await capture()
    // A paused animation leaves Vue attributes, focus and layout intact.
    const mask = await svg.evaluateHandle((el) => {
      const animations = []
      try {
        for (const child of el.children) {
          if (!(child instanceof SVGGraphicsElement)) continue
          const animation = child.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 1, fill: 'both' })
          animations.push(animation)
          animation.pause()
        }
        return animations
      } catch (e) {
        for (const animation of animations) animation.cancel()
        throw e
      }
    })
    let hidden
    try {
      if (!await mask.evaluate(list => list.length && list.every(a => getComputedStyle(a.effect.target).opacity === '0'))) return result('unknown')
      hidden = await capture()
      if (!hidden.equals(await capture())) return result('unknown')
    } finally {
      await mask.evaluate(list => list.forEach(a => a.cancel()))
      await mask.dispose()
    }
    if (!before.equals(await capture())) return result('unknown')
    return result(before.equals(hidden) ? 'empty' : 'visible')
  } catch {
    return result('unknown')
  } finally {
    await svg?.dispose()
  }
}

export async function scanPage(page, directory, prefix) {
  if (!/^[\w-]+$/.test(prefix)) throw new Error('Invalid screenshot prefix')
  const frames = []
  async function measure(scroll) {
    await settle(page)
    const frame = await page.evaluate(inspect)
    const file = prefix + '-' + frames.length + '.png'
    await page.screenshot({ path: join(directory, file), timeout: 10000 })
    frames.push({ file, scroll, ...frame })
  }
  await measure(null)
  const containers = await page.evaluateHandle(() => [document.scrollingElement, ...document.body.querySelectorAll('*')].filter(el =>
    el && el.checkVisibility() && el.clientHeight && el.scrollHeight > el.clientHeight + 1
    && (el === document.scrollingElement || ['auto', 'scroll'].includes(getComputedStyle(el).overflowY))))
  try {
    const sizes = await containers.evaluate(nodes => nodes.map(el => [el.scrollTop, el.scrollHeight - el.clientHeight, el.clientHeight]))
    for (const [i, [start, end, height]] of sizes.entries()) {
      const saved = await containers.evaluateHandle((nodes, i) => {
        const el = nodes[i]
        const ancestors = []
        for (let p = el; p; p = p.parentElement) ancestors.push([p, p.scrollTop, p.scrollLeft])
        const r = el.getBoundingClientRect()
        const outside = el !== document.scrollingElement && (r.top < 0 || r.bottom > innerHeight)
        if (outside) el.scrollIntoView({ block: 'center', behavior: 'instant' })
        return { ancestors, outside }
      }, i)
      try {
        const steps = Math.ceil(end / (Math.min(height, page.viewportSize()?.height || height) * 0.8))
        const moved = await saved.evaluate(s => s.outside)
        for (let n = start || moved ? 0 : 1; n <= steps; n++) {
          if (frames.length >= 24) return { frames, incomplete: 'scroll limit' }
          const target = Math.round(end * n / steps)
          await containers.evaluate((nodes, { i, target }) => nodes[i].scrollTo({ top: target, behavior: 'instant' }), { i, target })
          await settle(page)
          const scroll = await containers.evaluate((nodes, i) => {
            const el = nodes[i]
            if (!el.isConnected) throw new Error('Scroll container detached')
            const r = el.getBoundingClientRect()
            return { i, offset: el.scrollTop, end: el.scrollHeight - el.clientHeight, x: Math.round(r.x), y: Math.round(r.y) }
          }, i)
          if (Math.abs(scroll.offset - target) > 1 || Math.abs(scroll.end - end) > 1) return { frames, incomplete: 'scroll mismatch' }
          await measure(scroll)
        }
      } finally {
        await saved.evaluate(s => s.ancestors.forEach(([el, top, left]) => el.scrollTo({ top, left, behavior: 'instant' })))
        await saved.dispose()
        await settle(page)
      }
    }
  } finally {
    await containers.dispose()
  }
  return { frames }
}

export function compareEdges(reference, actual) {
  const edges = ([x, y, w, h]) => [x, y, x + w, y + h]
  return edges(actual).map((value, index) => value - edges(reference)[index])
}

export async function guardContext(context, url, errors, strictSockets = false) {
  await context.routeWebSocket('**/*', (ws) => {
    if (strictSockets) errors.add('blocked socket')
    ws.close()
  })
  await context.route('**/*', async (route) => {
    const req = route.request()
    if (new URL(req.url()).origin !== url.origin || !['GET', 'HEAD'].includes(req.method())) {
      errors.add('blocked request')
      return route.abort()
    }
    try {
      const response = await route.fetch({ maxRedirects: 0, timeout: 10000 })
      const status = response.status()
      if (status >= 300 && status < 400) {
        errors.add('redirect')
        return await route.abort()
      }
      if (status >= 400) errors.add('HTTP ' + status)
      await route.fulfill({ response })
    } catch {
      errors.add('request failed')
      await route.abort().catch(() => {})
    }
  })
}

async function visit(browser, url, viewport, mobile, dir) {
  const context = await browser.newContext({
    viewport, deviceScaleFactor: 1, hasTouch: mobile, isMobile: mobile,
    reducedMotion: 'reduce', locale: 'ru-RU', serviceWorkers: 'block'
  })
  const errors = new Set()
  try {
    await guardContext(context, url, errors)
    const page = await context.newPage()
    page.on('pageerror', () => errors.add('pageerror'))
    page.on('console', msg => msg.type() === 'error' && errors.add('console.error'))
    page.on('requestfailed', () => errors.add('request failed'))
    page.setDefaultTimeout(10000)
    const response = await page.goto(url.href)
    if (!response?.ok()) errors.add('navigation')
    await page.waitForLoadState('networkidle')
    // A simple text-only loading shell is not evidence of a working interface.
    await page.waitForFunction(() => document.querySelector('button,input,textarea,select,a[href],summary,[role],[aria-busy]'), null, { timeout: 2000 }).catch(() => {})
    const result = await scanPage(page, dir, mobile ? 'phone' : 'desktop')
    if (result.frames.some(frame => frame.viewport[2] !== viewport.width || frame.viewport[3] !== viewport.height)) errors.add('viewport mismatch')
    if (!result.frames.some(f => f.tested || f.findings.length)) errors.add('no actions measured')
    if (page.url() !== url.href) errors.add('route changed')
    return { ...result, errors: [...errors] }
  } catch (error) {
    return { incomplete: error.name, errors: [...errors] }
  } finally {
    await context.close()
  }
}

async function main([address, w, h, ...extra]) {
  const dir = await mkdtemp(join(tmpdir(), 'b24-air-'))
  console.log(dir)
  const report = { phase: 'arguments', status: 'incomplete', runs: [] }
  let browser
  try {
    const url = new URL(address)
    const width = Number(w ?? 1280)
    const height = Number(h ?? 832)
    if (url.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
      || url.username || url.password || extra.length || !!w !== !!h
      || ![width, height].every(v => Number.isInteger(v) && v >= 100 && v <= 4096)) throw new Error('Invalid arguments')
    report.phase = 'playwright-core'
    const require = createRequire(join(process.cwd(), 'package.json'))
    const { chromium } = require('playwright-core')
    report.phase = 'browser'
    browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--no-proxy-server'] })
    report.chromium = browser.version()
    report.phase = 'scan'
    for (const mobile of [false, true]) {
      const viewport = mobile ? { width: 390, height: 844 } : { width, height }
      const run = await visit(browser, url, viewport, mobile, dir)
      report.runs.push({ viewport, mobile, ...run })
    }
    if (report.runs.every(r => r.frames?.length && !r.incomplete && !r.errors.length)) {
      report.status = report.runs.some(r => r.frames.some(f => f.findings.length)) ? 'findings' : 'measured'
    }
  } catch (error) {
    report.failure = error.name
  } finally {
    await writeFile(join(dir, 'report.json'), JSON.stringify(report, null, 2) + '\n')
    console.log(report.phase, report.status)
    process.exitCode = { measured: 0, findings: 1, incomplete: 2 }[report.status]
    await browser?.close()
  }
}

// Older supported Node releases lack import.meta.main. Resolve linked Skill installs too.
const direct = import.meta.main ?? (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url))
if (direct) await main(process.argv.slice(2))

// Explicit design contracts for the active state. The caller owns locators,
// including the exact error and explanation. Never return text or selectors.
export async function checkComposition(contracts) {
  if (!Array.isArray(contracts) || !contracts.length) throw new Error('Missing composition checks')
  const seen = new Set()
  const results = []
  for (const { id, kind, target, related } of contracts) {
    if (!/^[a-z][a-z0-9_-]{0,63}$/.test(id) || typeof id !== 'string' || seen.has(id)
      || !['group', 'inline-error', 'initial', 'disabled-help'].includes(kind)) throw new Error('Invalid composition check')
    seen.add(id)
    let status = 'unknown'
    let other
    try {
      if (await target.count() !== 1) throw new Error('Ambiguous target')
      if (kind !== 'initial') {
        if (await related.count() !== 1) throw new Error('Ambiguous related element')
        other = await related.elementHandle({ timeout: 1500 })
      }
      const ok = await target.evaluate((el, { ref, type }) => {
        const visible = node => node?.isConnected && node.checkVisibility({ opacityProperty: true, visibilityProperty: true })
          && !node.closest('[hidden],[inert],[aria-hidden="true"]') && node.getBoundingClientRect().height > 0 && node.getBoundingClientRect().width > 0
        if (!visible(el)) return false
        if (type === 'initial') {
          const r = el.getBoundingClientRect()
          const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
          return r.width > 0 && r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth && el.contains(hit)
        }
        // eslint-disable-next-line unicorn/prefer-dom-node-text-content -- hidden descendants do not explain a disabled control
        if (!visible(ref) || !ref.innerText?.trim()) return false
        const style = getComputedStyle(ref)
        if ((['hidden', 'clip'].includes(style.overflowX) && ref.scrollWidth > ref.clientWidth + 1)
          || (['hidden', 'clip'].includes(style.overflowY) && ref.scrollHeight > ref.clientHeight + 1)) return false
        const linked = attr => Boolean(ref.id && (el.getAttribute(attr) || '').split(/\s+/).includes(ref.id)
          && document.getElementById(ref.id) === ref)
        if (type === 'group') {
          const group = el.closest('fieldset,[role="group"]')
          return Boolean(group && (group.querySelector(':scope > legend') === ref
            || (ref.id && (group.getAttribute('aria-labelledby') || '').split(/\s+/).includes(ref.id)
              && document.getElementById(ref.id) === ref)))
        }
        if (type === 'disabled-help') return el.matches(':disabled,[aria-disabled="true"]') && linked('aria-describedby')
        return el === document.activeElement && el.getAttribute('aria-invalid') === 'true'
          && (linked('aria-describedby') || linked('aria-errormessage'))
      }, { ref: other, type: kind }, { timeout: 2000 })
      status = ok ? 'pass' : 'fail'
    } catch {
      // Missing or stale locators cannot prove success.
    } finally {
      await other?.dispose().catch(() => {})
    }
    results.push({ id, kind, status })
  }
  return results
}
