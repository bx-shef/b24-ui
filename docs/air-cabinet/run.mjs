import { chromium } from './pw/index.mjs'
import assert from 'node:assert/strict'
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' })
const errors = []
async function scenario(width, screen, old = false) {
  const p = await b.newPage({
    viewport: { width, height: width === 390 ? 844 : 880 },
    deviceScaleFactor: 1.5,
    reducedMotion: 'reduce',
    isMobile: width === 390,
    hasTouch: width === 390,
  })
  p.setDefaultTimeout(6000)
  const url = 'http://127.0.0.1:5376/?screen=' + screen + (old ? '&before' : '')
  await p.route('**/*', (r) =>
    r.request().url().startsWith('http://127.0.0.1:5376/') && r.request().method() === 'GET'
      ? r.continue()
      : r.abort(),
  )
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 160))
  })
  await p.goto(url, { timeout: 45000 })
  await p.locator('.scene').waitFor({ timeout: 20000 })
  await p.waitForTimeout(440)
  const button = (t) => p.getByRole('button', { name: t, exact: true })
  const click = async (t) => (width === 390 ? button(t).tap() : button(t).click())
  const visible = async (t) => p.getByText(t, { exact: true }).first().waitFor()
  const wait = () => p.waitForTimeout(430)
  const shot = async (name) => {
    await wait()
    await p.screenshot({ path: 'shots/' + name + '.png', fullPage: true })
  }
  const suffix = width === 390 ? '-mobile' : ''
  if (old) {
    await shot('before-' + screen)
    await p.close()
    return
  }
  if (screen === 'support') {
    await click('Отправить')
    await visible('Опишите ситуацию, чтобы команда смогла помочь')
    const tx = p.getByPlaceholder('Опишите ситуацию')
    await tx.fill('После нажатия «Отправить на модерацию» ничего не происходит.')
    await click('Закрыть')
    await click('Продолжить')
    assert.ok((await tx.inputValue()).includes('модерацию'))
    await shot('after-support' + suffix)
    await p
      .locator('input[type=file]')
      .setInputFiles({ name: 'demo.png', mimeType: 'image/png', buffer: await p.screenshot() })
    await visible('demo.png')
    await click('Пожелание')
    await visible('Что улучшить?')
    await click('Отправить')
    await visible('Обращение создано')
  } else if (screen === 'notes') {
    await shot('after-notes' + suffix)
    await click('Подробнее ↓')
    await visible('Свернуть ↑')
    await click('Свернуть ↑')
    await click('Мои обращения')
    await visible('Демонстрационный раздел')
    await p.keyboard.press('Escape')
    await wait()
  } else {
    await shot('after-apps' + suffix)
    await click('Далее')
    await visible('7–12 из 12')
    await click('Назад')
    await visible('1–6 из 12')
    await click('Черновики')
    await visible('Найдено 5')
    await shot('after-rows' + suffix)
    await click('Сбросить всё')
    await visible('Найдено 12')
    const q =
      width === 390
        ? p.locator('[data-compact] button').first()
        : p.getByPlaceholder('Фильтр и поиск').first()
    await wait()
    await q.click()
    await wait()
    await button('Найти').waitFor()
    if (width === 390) {
      await shot('open' + suffix)
      await button('Найти').tap()
      await wait()
      await visible('Найдено 12')
      assert.equal(await button('Найти').isVisible(), false)
    }
    if (width !== 390) await shot('open' + suffix)
  }
  if (!old) assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  console.log('OK', screen, width)
  await p.close()
}
try {
  for (const [w, s] of [
    [536, 'support'],
    [920, 'notes'],
    [1030, 'apps'],
    [1030, 'rows'],
  ]) {
    for (const old of s === 'rows' ? [true] : [true, false]) {
      try {
        await scenario(w, s, old)
      } catch (e) {
        process.exitCode = 1
        console.log('FAIL', s, w, e.message.slice(0, 280))
      }
    }
  }
  for (const s of ['support', 'notes', 'apps'])
    try {
      await scenario(390, s)
    } catch (e) {
      process.exitCode = 1
      console.log('FAIL', s, 390, e.message.slice(0, 280))
    }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
