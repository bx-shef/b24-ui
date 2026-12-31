import { chromium } from './pw/index.mjs'
import assert from 'node:assert/strict'
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' })
const p = await b.newPage({ viewport: { width: 1030, height: 860 }, deviceScaleFactor: 1.5 })
p.setDefaultTimeout(4500)
const button = (name) => p.getByRole('button', { name, exact: true })
const wait = () => p.waitForTimeout(540)
const q = p.getByPlaceholder('Фильтр и поиск').first()
const result = () => p.locator('button.row').allInnerTexts()
try {
  await p.goto('http://127.0.0.1:5376/?screen=apps', { timeout: 35000 })
  await wait()
  await q.click()
  await wait()
  await button('Статус').click()
  await wait()
  await p.getByRole('option', { name: 'Черновик' }).click()
  await p.keyboard.press('Escape')
  await wait()
  await button('Регионы').click()
  await wait()
  await p.getByRole('option', { name: 'BY' }).click()
  await p.keyboard.press('Escape')
  await wait()
  await p.screenshot({ path: 'shots/combined.png' })
  await button('Найти').click()
  await wait()
  assert.deepEqual(
    (await result()).map((s) => s.split('\n')[0]),
    ['Импорт из клиент-банка', 'Коннектор для CRM'],
  )
  await p.screenshot({ path: 'shots/result.png' })
  await p.locator('button.row').first().click()
  await p.getByText('Установок — 120').waitFor()
  await p.keyboard.press('Escape')
  await wait()
  assert.equal((await result()).length, 2)
  await p.getByText('Установок — 120').waitFor({ state: 'hidden' })
  assert.deepEqual(
    (await result()).map((s) => s.split('\n')[0]),
    ['Импорт из клиент-банка', 'Коннектор для CRM'],
  )
  assert.ok(
    (await p.locator('.bar').innerText()).includes('BY') &&
      (await p.locator('.bar').innerText()).includes('Черновик'),
  )
  await button('Сбросить всё').click()
  await q.fill('sms')
  await p.keyboard.press('Enter')
  await wait()
  assert.deepEqual(
    (await result()).map((s) => s.split('\n')[0]),
    ['SMS-ассистент', 'Колибри SMS'],
  )
  await button('Сбросить всё').click()
  await wait()
  await q.fill('zzxyz')
  await p.keyboard.press('Enter')
  await wait()
  await p.getByText('Ничего не найдено').waitFor()
  await p.getByText('Очистить фильтр', { exact: true }).click()
  await wait()
  assert.equal((await result()).length, 6)
  console.log('OK filter')
} finally {
  await b.close()
}
