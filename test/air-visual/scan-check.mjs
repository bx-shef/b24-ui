import assert from 'node:assert/strict'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { scanPage, compareEdges } from '../../skills/b24-ui-design-review/scripts/scan.mjs'

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
try {
  const dir = await mkdtemp(join(tmpdir(), 'air-check-'))
  console.log(dir)
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const check = async (name, html) => {
    await page.setContent('<!doctype html>' + html)
    const result = await scanPage(page, dir, name)
    assert(!result.incomplete && result.frames.length)
    return result.frames
  }
  const delayed = await check('delayed', `<main aria-busy="true">Подождите</main>
    <script>setTimeout(() => {
      document.querySelector('main').outerHTML = '<a href="#" style="display:block;width:50px;overflow:hidden;white-space:nowrap">Отправить документы</a>'
    }, 800)</script>`)
  assert.deepEqual(delayed[0].findings.map(f => f.reason), ['truncated'])
  const nested = await check('nested', `<button>В начало</button><div style="height:140vh"></div>
    <section style="height:100px;overflow:auto"><div style="height:220px"></div>
    <button style="white-space:nowrap;width:40px;overflow:hidden">Перенести встречу</button></section>`)
  assert.equal(nested[0].findings.length, 0)
  assert(nested.at(-1).findings.some(f => f.reason === 'truncated'))
  assert.deepEqual(await page.evaluate(() => [scrollY, document.querySelector('section').scrollTop]), [0, 0])
  assert.equal((await check('empty', ''))[0].findings[0].reason, 'empty')
  assert.equal((await check('wide', '<div style="width:700px">Описание</div>'))[0].findings[0].reason, 'overflow')
  assert.deepEqual(compareEdges([10, 10, 50, 20], [9, 12, 54, 15]), [-1, 2, 3, -3])
  console.log('OK: delayed render, nested scroll, empty, overflow, edges')
} finally {
  await browser.close()
}
