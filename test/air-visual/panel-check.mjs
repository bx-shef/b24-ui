import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { measurePanel, panelReview } from '../../skills/b24-ui-design-review/scripts/panel.mjs'

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 832 } })
  await page.setContent(`
    <style>
      [role=dialog] { width:1200px; height:800px; display:flex; flex-direction:column }
      [data-slot=body] { flex:1; overflow:auto }
      [data-slot=footer] { height:80px }
    </style>
    <div role="dialog">
      <div data-slot="body">
        <input value="PRIVATE">
        <div style="height:500px"></div>
        <p hidden>hidden</p>
      </div>
      <div data-slot="footer"><button>Save</button></div>
    </div>`)
  const dialog = page.getByRole('dialog')
  const first = await measurePanel(dialog)
  assert.deepEqual(Object.keys(first).sort(), ['gap', 'height', 'viewport', 'width'])
  await dialog.locator('[data-slot=body]').evaluate((el) => {
    const clip = document.createElement('div')
    clip.style.cssText = 'overflow:hidden;height:10px'
    const text = document.createElement('p')
    text.style.marginTop = '140px'
    text.textContent = 'Clipped'
    clip.append(text)
    el.append(clip)
  })
  assert.deepEqual(await measurePanel(dialog), first)
  for (const part of ['body', 'footer']) {
    const slot = dialog.locator(`[data-slot="${part}"]`)
    await slot.evaluate((el) => {
      el.style.visibility = 'hidden'
    })
    assert.equal(await measurePanel(dialog), null)
    await slot.evaluate((el) => {
      el.style.visibility = ''
    })
  }
  assert.deepEqual(panelReview(first, 'short'), ['width', 'gap'])
  assert.deepEqual(panelReview(first, 'wide'), ['gap'])
  assert.equal(panelReview(first, 'unknown'), null)
  assert.equal(panelReview(null, 'short'), null)
  await dialog.evaluate((el) => {
    el.style.width = '560px'
    el.style.height = '200px'
  })
  assert.deepEqual(panelReview(await measurePanel(dialog), 'short'), [])
  await page.setViewportSize({ width: 390, height: 844 })
  assert.deepEqual(panelReview(await measurePanel(dialog), 'sheet'), ['overflow'])
  await dialog.evaluate((el) => {
    el.style.width = '100%'
  })
  assert.deepEqual(panelReview(await measurePanel(dialog), 'sheet'), [])
  await dialog.locator('[data-slot=body]').evaluate((el) => {
    el.scrollTop = 10
  })
  assert.equal(await measurePanel(dialog), null)
  await dialog.locator('[data-slot=body]').evaluate((el) => {
    el.scrollTop = 0
  })
  assert.ok(await measurePanel(dialog))
  await dialog.locator('[data-slot=footer]').evaluate(el => el.remove())
  assert.equal(await measurePanel(dialog), null)
  console.log('OK: panel width, whitespace, mobile, incomplete evidence and data boundary')
} finally {
  await browser.close()
}
