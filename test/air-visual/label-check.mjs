import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { measureLabel } from '../../skills/b24-ui-design-review/scripts/scan.mjs'
import { matchesOutlet } from '../../skills/b24-ui-design-review/scripts/picker.mjs'

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
try {
  const page = await browser.newPage()
  const text = 'Создать приложение'
  const button = '<button data-b24-pick="a"><span data-slot="labelInner">' + text + '</span></button>'
  const check = async (html, status, expected = text) => {
    await page.setContent('<!doctype html>' + html)
    assert.deepEqual(await measureLabel(page.locator('button'), 'create', expected), { id: 'create', status }, html)
  }
  const narrow = '<style>button{font:16px monospace;width:5.2ch;word-break:break-all;padding:0;border:0}</style>'
  await check(narrow + '<button>Отмена</button>', 'split-word', 'Отмена')
  await check(narrow + '<button><span>Отмен</span>а</button>', 'split-word', 'Отмена')
  await check('<button style="width:12ch;font:16px monospace">Создать приложение</button>', 'readable')
  await check('<button>Создать <b>прило</b>жение</button>', 'readable')
  await check('<button>S<sup style="font-size:1em;position:relative;top:-12px">ave</sup></button>', 'readable', 'Save')
  await check('<button style="font:16px/10px monospace;width:5.2ch;word-break:break-all;padding:8px 0;border:0">Отмена</button>', 'split-word', 'Отмена')
  await check('<button><span style="display:block;text-align:left">От</span><span style="display:block;padding-left:40px">мена</span></button>', 'split-word', 'Отмена')
  await check('', 'unknown')
  await check(button + button, 'unknown')
  await check(button, 'mismatch', 'Создать')
  await check(button, 'readable')
  assert.equal(await matchesOutlet(page, 'a', 'footer'), false)
  for (const css of ['opacity:0', 'color:transparent', 'display:none', 'visibility:hidden']) {
    await check('<style>span{' + css + '}</style>' + button, 'hidden')
  }
  await check('<style>span{display:block;white-space:nowrap;overflow:hidden;width:70px;text-overflow:ellipsis}</style>' + button, 'clipped')
  await check(button + '<div style="position:fixed;inset:0;background:white"></div>', 'covered')
  await check(button.replace('</button>', '<i style="position:absolute;inset:0;background:white"></i></button>'), 'covered')
  const modal = '<div role="dialog" style="position:fixed"><div data-slot="footer">' + button + '</div></div>'
  await check('<style>body{height:0;overflow:hidden}</style>' + modal, 'readable')
  assert.equal(await matchesOutlet(page, 'a', 'footer'), true)
  await page.locator('[role=dialog]').evaluate(el => el.removeAttribute('role'))
  assert.equal(await matchesOutlet(page, 'a', 'footer'), false)
  const card = '<form><div data-slot="container">' + button + '</div></form>'
  await check(card, 'readable')
  assert.equal(await matchesOutlet(page, 'a', 'card'), true)
  await check(card.replace('</button>', '<span data-slot="labelInner">X</span></button>'), 'unknown')
  assert.equal(await matchesOutlet(page, 'a', 'card'), false)
  await check(card + card, 'unknown')
  assert.equal(await matchesOutlet(page, 'a', 'card'), false)
  console.log('OK: copy, clipping, visibility, occlusion, outlet identity')
} finally {
  await browser.close()
}
