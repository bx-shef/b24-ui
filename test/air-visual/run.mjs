import assert from 'node:assert/strict'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { chromium } from 'playwright-core'
import { scanPage } from '../../skills/b24-ui-design-review/scripts/scan.mjs'
import { bundle, root } from './build.mjs'
import { cases, checkCase } from './cases/check.mjs'

const args = process.argv.slice(2)
const local = args[0] === '--local'
const scan = args.length === 1 && args[0] === '--scan'
const examples = scan || (args.length === 1 && args[0] === '--cases')
if (!examples && args.length && (!local || ![1, 3].includes(args.length))) {
  throw new Error('Usage: node test/air-visual/run.mjs [--scan | --cases | --local [WIDTH HEIGHT]]')
}
const width = Number(args[1] ?? 1280)
const height = Number(args[2] ?? 832)
for (const size of [width, height]) assert(Number.isInteger(size) && size >= 100 && size <= 4096, 'Expected 100–4096 CSS pixels')

const origin = 'http://air.test'
const types = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webp': 'image/webp'
}

async function settle(page) {
  await page.waitForSelector('html[data-vue-ready="true"]', { state: 'attached' })
  // Keep the polled predicate synchronous. A Promise is truthy even before its result.
  await page.locator('[data-air-pending]').first().waitFor({ state: 'detached' })
  await page.evaluate(() => document.fonts.ready.then(() => true))
  await page.waitForFunction(() => {
    if (document.querySelector('[data-air-pending]') || document.fonts.status !== 'loaded') return false
    return !document.getAnimations().some(a => a.playState === 'running' && Number.isFinite(a.effect?.getComputedTiming().endTime))
  })
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
}

// Record fonts actually used for visible glyphs, including system fallbacks.
async function renderedFonts(page) {
  const session = await page.context().newCDPSession(page)
  try {
    await session.send('DOM.enable')
    await session.send('CSS.enable')
    const { root } = await session.send('DOM.getDocument')
    const { nodeIds } = await session.send('DOM.querySelectorAll', {
      nodeId: root.nodeId,
      selector: 'h1,h2,h3,p,output,button,button span,label,[role="dialog"] [data-slot="title"]'
    })
    const names = new Set()
    for (const nodeId of nodeIds.slice(0, 40)) {
      const { fonts } = await session.send('CSS.getPlatformFontsForNode', { nodeId })
      for (const font of fonts) names.add(font.familyName)
    }
    return [...names].sort()
  } finally {
    await session.detach()
  }
}

async function capture(page, viewport, file) {
  await settle(page)
  assert.equal(await page.locator('[data-air-pending]').count(), 0)
  const metrics = await page.evaluate(() => {
    const box = document.getElementById('app').getBoundingClientRect()
    return {
      viewport: [innerWidth, innerHeight],
      root: [box.x, box.y, box.width, box.height],
      dpr: devicePixelRatio,
      touch: navigator.maxTouchPoints > 0,
      scrollWidth: document.documentElement.scrollWidth,
      fontFamily: getComputedStyle(document.body).fontFamily,
      fonts: document.fonts.status,
      failedFonts: [...document.fonts].filter(f => f.status === 'error').length
    }
  })
  metrics.sampledFonts = await renderedFonts(page)
  if (!local) assert(metrics.sampledFonts.length, 'No text rendered')
  const png = await page.screenshot({ path: file, animations: 'disabled', scale: 'css' })
  metrics.png = [png.readUInt32BE(16), png.readUInt32BE(20)]
  const size = [viewport.width, viewport.height]
  assert.deepEqual(metrics.viewport, size)
  assert.deepEqual(metrics.png, size)
  assert.deepEqual(metrics.root.slice(0, 3), [0, 0, viewport.width])
  assert(metrics.root[3] >= viewport.height)
  assert.equal(metrics.scrollWidth, viewport.width, 'Horizontal overflow')
  assert.equal(metrics.dpr, 1)
  assert.equal(metrics.fonts, 'loaded')
  assert.equal(metrics.failedFonts, 0)
  return metrics
}

async function checkDialog(page, mobile, screenshot) {
  const press = locator => mobile ? locator.tap() : locator.click()
  const button = name => page.getByRole('button', { name, exact: true })
  const trigger = button('Удалить интеграцию')
  const dialog = page.getByRole('dialog')
  const cancel = button('Отмена')
  const confirm = button('Да, удалить')
  const checks = []
  let backgroundBlocked
  for (const action of ['cancel', 'escape', 'confirm']) {
    await press(trigger)
    await dialog.waitFor()
    await settle(page)
    assert(await dialog.evaluate(el => el.contains(document.activeElement)))
    assert(!await confirm.evaluate(el => document.activeElement === el))
    if (action === 'cancel') {
      const [primary, secondary] = await Promise.all([confirm.boundingBox(), cancel.boundingBox()])
      const { width, height } = page.viewportSize()
      for (const box of [primary, secondary]) {
        assert(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height)
      }
      if (mobile) assert(primary.y + primary.height <= secondary.y, 'Expected stacked buttons')
      else assert(primary.x + primary.width <= secondary.x, 'Expected adjacent buttons')
      const background = await page.locator('main button').first().evaluate((el) => {
        const r = el.getBoundingClientRect()
        return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
      })
      backgroundBlocked = !background
      assert.equal(background, false, 'Modal must intercept background clicks')
      await screenshot('dialog')
    }
    if (action === 'escape') await page.keyboard.press('Escape')
    else await press(action === 'cancel' ? cancel : confirm)
    await dialog.waitFor({ state: 'hidden' })
    await settle(page)
    const state = await page.locator('output').textContent()
    assert.equal(state, action === 'confirm'
      ? 'Интеграций 0 · Вебхуков 0 · Подтверждений 1'
      : 'Интеграций 1 · Вебхуков 2 · Подтверждений 0')
    if (action !== 'confirm') await page.waitForFunction(() => document.activeElement?.textContent?.trim() === 'Удалить интеграцию')
    checks.push({ action, state, backgroundBlocked })
  }
  await screenshot('result')
  return checks
}

async function run(browser, assets, dir, mobile, sample) {
  const screen = mobile ? 'phone' : 'desktop'
  const name = sample ? [sample.id, sample.broken ? 'broken' : 'valid', screen].join('-') : screen
  const viewport = mobile ? { width: 390, height: 844 } : { width, height }
  const context = await browser.newContext({
    viewport, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, locale: 'ru-RU',
    serviceWorkers: 'block', reducedMotion: 'reduce', colorScheme: 'light'
  })
  const errors = []
  try {
    await context.route('**/*', (route) => {
      const req = route.request()
      const url = new URL(req.url())
      const path = url.pathname === '/' ? '/index.html' : url.pathname
      if (req.method() !== 'GET' || url.origin !== origin || !assets.has(path)) {
        errors.push('Blocked request')
        return route.abort()
      }
      return route.fulfill({
        body: assets.get(path),
        contentType: types[extname(path)] || 'application/octet-stream',
        headers: { 'Content-Security-Policy': 'default-src \'self\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data:; font-src \'self\' data:; connect-src \'none\'; form-action \'none\'; object-src \'none\'; frame-src \'none\'' }
      })
    })
    const page = await context.newPage()
    page.setDefaultTimeout(10000)
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    const shots = {}
    let inspection
    let target
    const screenshot = async (state) => {
      if (scan && (state === 'before' || state === 'dialog')) {
        inspection = await scanPage(page, dir, name + '-scan')
        const names = { V1: 'Сохранить', V2: 'Создать приложение', V3: 'Расшифровка' }
        target = sample.broken && await page.getByRole('button', { name: names[sample.id], exact: true }).boundingBox()
      }
      const file = name + '-' + state + '.png'
      shots[file] = await capture(page, viewport, join(dir, file))
      assert.equal(shots[file].touch, mobile)
    }
    if (sample) await page.addInitScript((value) => {
      window.airCase = value
    }, { id: sample.id, broken: !!sample.broken })
    await page.goto(origin)
    await settle(page)
    let checks = []
    if (sample) checks = await checkCase(page, mobile, sample, screenshot, checkDialog)
    else if (local) await screenshot('local')
    else checks = await checkDialog(page, mobile, screenshot)
    assert.deepEqual(errors, [])
    if (scan) {
      assert(inspection?.frames.length && !inspection.incomplete)
      assert.equal(inspection.frames[0].scroll, null)
      const expected = sample.broken ? [sample.id === 'V2' ? 'truncated' : 'covered'] : []
      if (sample.id === 'V3') assert(inspection.frames.some(f => f.scroll?.offset > 0 && f.scroll.offset === f.scroll.end))
      for (const frame of inspection.frames) {
        assert(frame.tested > 0)
        if (target) {
          const [x, y, w, h] = frame.findings[0]?.area || []
          assert(Math.abs(x - target.x) <= 1 && Math.abs(y + (frame.scroll?.offset || 0) - target.y) <= 1
            && Math.abs(w - target.width) <= 1 && Math.abs(h - target.height) <= 1, JSON.stringify(frame))
        }
        assert.deepEqual(frame.findings.map(f => f.reason), expected, JSON.stringify(frame))
      }
    }
    return { name, inspection, expected: sample?.expected, shots, checks }
  } finally {
    await context.close()
  }
}

const results = join(root, 'results')
await mkdir(results, { recursive: true })
const dir = await mkdtemp(join(results, examples ? 'cases-' : local ? 'local-' : 'check-'))
console.log(dir)
let phase = 'build'
try {
  const assets = await bundle(local, examples)
  phase = 'browser'
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: ['--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND']
  })
  try {
    phase = 'check'
    const report = { chromium: browser.version(), local, runs: [] }
    for (const mobile of [false, true]) {
      for (const sample of examples ? cases : [undefined]) {
        try {
          const result = await run(browser, assets, dir, mobile, sample)
          report.runs.push(result)
          console.log(result.name, Object.keys(result.shots), result.checks)
        } catch (error) {
          if (!sample) throw error
          report.runs.push({ ...sample, mobile, error: error.message })
          console.error(sample.id, mobile, error.message)
          process.exitCode = 1
        }
      }
    }
    if (examples) {
      report.passed = report.runs.filter(r => !r.error).length
      console.log(report.passed + '/18')
      if (report.passed !== 18) process.exitCode = 1
    }
    await writeFile(join(dir, 'report.json'), JSON.stringify(report, null, 2) + '\n')
  } finally {
    await browser.close()
  }
} catch (error) {
  await writeFile(join(dir, 'failure.json'), JSON.stringify({ phase, error: error.name }))
  throw error
}
