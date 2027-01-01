import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile, rm } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { feedback, checkRegression } from '../../skills/b24-ui-design-review/scripts/feedback.mjs'

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const server = createServer((_req, res) => {
  res.setHeader('Content-Type', 'text/html')
  res.end('<!doctype html><html lang="en"><title>Example</title><body><main><button>private-marker</button></main></body></html>')
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const dirs = []
let broken = true
async function run(history = [], options = {}) {
  const report = await feedback({
    browser, history, profile: 'air', axePath: process.env.AXE,
    address: 'http://127.0.0.1:' + server.address().port, allowed: true, unchanged: true,
    states: ['opened'],
    exercise: async (page, size, checkpoint) => {
      if (broken) {
        await page.evaluate(() => {
          const image = document.createElement('img')
          image.style.width = '335px'
          image.style.height = '40px'
          image.style.display = 'block'
          document.querySelector('main').append(image)
        })
      }
      await checkpoint('opened')
      return { visible: await page.locator('button').isVisible(), completed: !broken }
    },
    ...options
  })
  dirs.push(report.directory)
  const raw = await readFile(report.directory + '/feedback.json', 'utf8')
  assert.ok(!raw.includes('private-marker'))
  return report
}
try {
  assert.ok(process.env.AXE)
  const original = await run()
  assert.equal(original.next, 'edit')
  assert.equal(original.target, 'narrow:action:completed')
  assert.equal(original.views.narrow.layout.overflow, 0)
  assert.ok(original.views.narrow.layout.below44)
  assert.ok(original.failures.includes('narrow:narrow-opened-0.png:overflow'))
  assert.ok(original.failures.includes('phone-opened:axe:image-alt'))
  assert.equal(original.views.phone.states.opened.layout.overflow, 0)
  broken = false
  const fixed = await run([original])
  assert.equal(fixed.reason, 'review')
  const record = JSON.parse(await readFile(original.directory + '/regression.json', 'utf8'))
  assert.equal(checkRegression(record, original).pass, false)
  assert.equal(checkRegression(record, fixed).pass, true)
  assert.throws(() => checkRegression(record, { ...fixed, incomplete: 'history' }))
  assert.throws(() => checkRegression({ ...record, contract: '' }, fixed))
  assert.throws(() => checkRegression({ ...record, scenario: 'changed' }, fixed))
  assert.equal((await run([], { exercise: () => ({ visible: true }) })).reason, 'incomplete')
  assert.equal((await run([], { states: ['bad', 'bad'] })).reason, 'incomplete')
  assert.equal((await run([], { axePath: undefined })).reason, 'incomplete')
  console.log('OK: Air states, widths, accessibility, privacy and missing checks')
} finally {
  server.close()
  await browser.close()
  for (const dir of dirs) await rm(dir, { recursive: true })
}
