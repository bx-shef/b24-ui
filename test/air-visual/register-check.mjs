import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { inspectRegister } from '../../skills/b24-ui-design-review/scripts/register.mjs'

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 832 } })
  const check = () => inspectRegister(page)
  await page.setContent('<h1>Сделки</h1>')
  assert.ok(Object.values(await check()).every(value => value === null))
  await page.setContent(`
    <style>
      header,footer {display:flex;align-items:center;gap:12px}
      footer {justify-content:space-between}
      table {width:100%}
      td {height:90px}
    </style>
    <header><h1>Сделки</h1><button style="background:green">+ Создать</button>
    <div data-entry><input aria-haspopup="dialog"></div></header>
    <div style="overflow:auto;height:80px"><table><tbody>
    <tr><td><button aria-haspopup="menu">≡</button></td><td>Заказ</td></tr>
    </tbody></table></div>
    <footer><div>Всего 31<br><strong>Сумма</strong></div><button>1</button><select><option>10</option></select></footer>
  `)
  assert.ok(Object.values(await check()).every(Boolean))
  await page.locator('h1').evaluate(el => el.append(' 31'))
  await page.locator('header').evaluate((el) => {
    const text = document.createElement('p')
    text.textContent = 'Найдено 31'
    el.after(text)
  })
  await page.locator('button,input,select').evaluateAll(els => els.forEach(el => el.remove()))
  assert.ok(Object.values(await check()).every(value => value === false))
  await page.setViewportSize({ width: 390, height: 844 })
  assert.ok(Object.values(await check()).every(value => value === null))
} finally {
  await browser.close()
}
