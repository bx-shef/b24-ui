// Run from the repo root after building Play. Uses only synthetic values.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium' })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(6000)
  let request
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.host !== 'example.test') return route.abort()
    if (url.pathname === '/api/ai/play') {
      request = route.request().postDataJSON()
      return route.fulfill({ json: { ops: ['after tax name'] } })
    }
    if (!url.pathname.startsWith('/play/')) return route.abort()
    return route.fulfill({ body: readFileSync('playgrounds/repl/dist/' + (url.pathname.slice(6) || 'index.html')), contentType: url.pathname.endsWith('.js') ? 'application/javascript' : url.pathname.endsWith('.css') ? 'text/css' : 'text/html' })
  })
  const click = async (name) => {
    await page.getByRole('button', { name }).first().click()
    await page.locator('aside').getByText('Проверяю команду…').waitFor({ state: 'hidden' })
  }
  const field = id => page.locator('[data-field="' + id + '"] input')
  for (const width of [360, 390, 767, 768, 1280]) {
    await page.setViewportSize({ width, height: 760 })
    await page.emulateMedia({ reducedMotion: width === 390 ? 'reduce' : 'no-preference', colorScheme: width === 767 ? 'dark' : 'light' })
    await page.goto('https://example.test/play/?studio=company')
    await field('phone').fill('private-test')
    await field('comment').fill('memo-test')
    const phone = await field('phone').elementHandle()
    await click(/Добавь почту/)
    await field('email').waitFor()
    assert.equal(await page.locator('aside').getByText(/Проверьте замечания/).count(), 0)
    await click(/Дополнительно/)
    assert.equal(await field('comment').inputValue(), 'memo-test')
    await click(/Почту выше/)
    assert.equal(await phone.evaluate(el => el.isConnected), true)
    await field('email').fill('local@test.example')
    await click('Отменить')
    assert.equal(await field('email').inputValue(), 'local@test.example')
    assert.equal(await field('phone').inputValue(), 'private-test')
    await click('Сохранить')
    await page.getByText('Заполните поле', { exact: true }).first().waitFor()
    await field('name').fill('name-test')
    await page.locator('textarea').fill('Добавь ИНН')
    await click('Отправить')
    await field('tax').waitFor()
    assert.deepEqual(Object.keys(request).sort(), ['liveForm', 'prompt'])
    assert.doesNotMatch(JSON.stringify(request), /private-test|memo-test|name-test|local@test/)
    await click(/Покажи список/)
    await page.getByLabel('Поиск компаний').fill('Лён')
    await click('Лён')
    await click('Новая компания')
    assert.equal(await field('name').inputValue(), 'name-test')
    assert.equal(await page.getByLabel('Поиск компаний').inputValue(), 'Лён')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    await click(/^Код$/)
    const link = await page.getByText('Открыть копию', { exact: false }).getAttribute('href')
    const app = JSON.parse(inflateSync(Buffer.from(link.split('#')[1], 'base64')))['App.vue']
    assert.equal(app.trim(), (await page.locator('pre').textContent()).trim())
    assert.doesNotMatch(app + page.url(), /private-test|memo-test|name-test|local@test/)
    await page.reload()
    assert.equal(await field('tax').inputValue(), '')
    assert.equal(await field('phone').inputValue(), '')
    await click(/Добавь промо/)
    await field('name').fill('Тест')
    await click('Сохранить')
    await page.getByText('Карточка готова', { exact: true }).first().waitFor()
    console.log('OK', width)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
