import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { checkComposition } from '../../skills/b24-ui-design-review/scripts/scan.mjs'
import { decide } from '../../skills/b24-ui-design-review/scripts/cycle.mjs'

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
try {
  const page = await browser.newPage()
  const reports = []
  for (const broken of [true, false]) {
    const composition = {}
    for (const [size, width] of [['phone', 390], ['desktop', 1280]]) {
      await page.setViewportSize({ width, height: 832 })
      await page.setContent(`<fieldset><legend id="title" ${broken ? 'hidden' : ''}>Items</legend>
        <input id="field" aria-invalid="true" aria-describedby="msg">
        <span id="msg">Missing</span></fieldset>
        <button disabled aria-describedby="${broken ? 'other' : 'hint'}">Save</button>
        <span id="hint">Fill all fields</span>
        <textarea style="display:block;margin-top:${broken ? 930 : 4}px"></textarea>`)
      if (!broken) await page.focus('#field')
      const el = selector => page.locator(selector)
      const list = [
        { id: 'group', kind: 'group', target: el('#field'), related: el('#title') },
        { id: 'error', kind: 'inline-error', target: el('#field'), related: el('#msg') },
        { id: 'note', kind: 'initial', target: el('textarea') },
        { id: 'why', kind: 'disabled-help', target: el('button'), related: el('#hint') }
      ]
      const result = await checkComposition(list)
      assert.equal(result.length, 4)
      assert.ok(result.every(item => item.status === (broken ? 'fail' : 'pass')))
      if (!broken) {
        await el('#hint').evaluate(node => node.style.cssText = 'display:block;width:0;height:20px;overflow:hidden')
        assert.equal((await checkComposition([list[3]]))[0].status, 'fail')
      }
      composition[size] = result
      assert.equal((await checkComposition([{ ...list[0], target: el('select') }]))[0].status, 'unknown')
      await assert.rejects(checkComposition([list[0], list[0]]))
    }
    reports.push({ composition, actions: true, visual: true, build: true, types: true, state: true, desktop: true, phone: true,
      failures: [], labels: Object.fromEntries(['desktop', 'phone'].map(k => [k, [{ id: 'save', status: 'readable' }]])),
      icons: { desktop: [], phone: [] } })
  }
  const check = runs => decide({ mode: 'repair', runs, allowed: true, unchanged: true })
  assert.equal(check(reports.slice(0, 1)).next, 'edit')
  assert.equal(check(reports).reason, 'verified')
  assert.equal(check([reports[0], { ...reports[1], composition: undefined }]).reason, 'incomplete')
  assert.equal(check([...reports].reverse()).reason, 'regression')
  const changed = structuredClone(reports[1])
  changed.composition.phone[0].kind = 'initial'
  assert.equal(check([changed]).reason, 'incomplete')
  changed.composition.desktop[0].kind = 'initial'
  assert.equal(check([reports[0], changed]).reason, 'incomplete')
  console.log('OK: 8 defects, 8 controls, ambiguous evidence and cycle gates')
} finally {
  await browser.close()
}
