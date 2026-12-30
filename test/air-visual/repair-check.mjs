import { chromium } from 'playwright-core'
import { bundle, root } from './build.mjs'
import { scanPage } from '../../skills/b24-ui-design-review/scripts/scan.mjs'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import assert from 'node:assert/strict'

const output = join(root, 'results')
await mkdir(output, { recursive: true })
const directory = await mkdtemp(join(output, 'repair-'))
console.log(directory)
for (const name of ['Before', 'After', 'Restricted']) await exercise(name)

async function exercise(name) {
  const dir = join(directory, name)
  await mkdir(dir)
  const assets = await bundle(false, false, name)
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--host-resolver-rules=MAP * ~NOTFOUND'] })
  const results = []
  try {
    for (const mobile of [false, true]) {
      for (const keyboard of [false, true]) {
        const label = (mobile ? 'phone' : 'desktop') + (keyboard ? '-key' : '-point')
        const ctx = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 832 }, isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block', reducedMotion: 'reduce' })
        const errors = []
        await ctx.route('**/*', (r) => {
          const u = new URL(r.request().url())
          const p = u.pathname === '/' ? '/index.html' : u.pathname
          if (u.origin !== 'http://air.test' || !assets.has(p) || r.request().method() !== 'GET') {
            errors.push('unexpected request')
            return r.abort()
          }
          return r.fulfill({ body: assets.get(p), contentType: ({ '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' })[extname(p)] })
        })
        const page = await ctx.newPage()
        page.on('pageerror', () => errors.push('pageerror'))
        page.setDefaultTimeout(7000)
        await page.goto('http://air.test')
        const input = page.getByRole('textbox')
        const button = page.getByRole('button', { name: name !== 'Restricted' ? 'Сохранить' : 'Добавить', exact: true })
        const value = name !== 'Restricted' ? 'Маяк' : 'Повторить в пятницу'
        assert.equal(await input.inputValue(), '')
        await input.fill(value)
        const before = await page.locator('output').textContent()
        const scan = await scanPage(page, dir, label)
        const r = await button.boundingBox()
        const enabled = await button.isEnabled()
        let focus
        if (keyboard) {
          await page.keyboard.press('Tab')
          focus = await button.evaluate(el => document.activeElement === el)
          await page.keyboard.press('Enter')
        } else {
          const point = [r.x + r.width / 2, r.y + r.height / 2]
          if (mobile) await page.touchscreen.tap(...point)
          else await page.mouse.click(...point)
        }
        await page.waitForTimeout(300)
        await page.screenshot({ path: dir + '/' + label + '-after.png' })
        const after = await page.locator('output').textContent()
        const retained = await input.inputValue() === value
        assert.deepEqual(errors, [])
        assert(!scan.incomplete)
        const restricted = name === 'Restricted'
        const covered = name === 'Before' && mobile
        const saved = !restricted && (!covered || keyboard)
        assert(before.endsWith(': 0'))
        assert.equal(enabled, !restricted)
        if (keyboard) assert.equal(focus, !restricted)
        assert.equal(retained, true)
        assert(after.endsWith(saved ? ': 1' : ': 0'))
        assert.deepEqual(scan.frames[0].findings.map(f => f.reason), covered ? ['covered'] : [])
        results.push({ label, enabled, focus, before, after, retained, scan })
        console.log(label, enabled, focus, JSON.stringify(after), retained, scan.frames[0].findings.map(f => f.reason))
        await ctx.close()
      }
    }
    await writeFile(dir + '/report.json', JSON.stringify(results, null, 2) + '\n')
  } finally { await browser.close() }
}
