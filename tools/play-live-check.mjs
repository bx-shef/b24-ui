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
      const ops = request.prompt === 'Отключи фильтр' ? ['off filter'] : request.prompt === 'Верни комментарий' ? ['main comment'] : ['after tax name']
      return route.fulfill({ json: { ops } })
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
    await click('В чат · Телефон')
    assert.equal(await page.locator('textarea').inputValue(), 'Телефон ')
    assert.ok(await page.locator('textarea').evaluate(el => el === document.activeElement))
    await page.locator('textarea').fill('')
    const steps = page.locator('aside ol li')
    if (width === 1280) {
      const url = page.url()
      await click('Сохранить')
      await page.getByRole('button', { name: /Добавь почту/ }).click()
      await steps.first().waitFor()
      assert.equal(await steps.count(), 1)
      assert.ok(await field('email').isVisible())
      assert.equal(await field('name').evaluate(el => el.required), false)
      assert.ok(await page.getByRole('button', { name: 'Сохранить' }).isDisabled())
      assert.equal(page.url(), url)
      await click('Остановить')
      await page.getByText('Проверено локально', { exact: true }).waitFor()
      await field('email').waitFor({ state: 'detached' })
      assert.equal(await steps.count(), 0)
      assert.equal(page.url(), url)
      assert.equal(await field('phone').inputValue(), 'private-test')
    }
    const phone = await field('phone').elementHandle()
    await click(/Добавь почту/)
    await field('email').waitFor()
    assert.equal(await steps.count(), 3)
    await click('Отменить')
    await field('email').waitFor({ state: 'detached' })
    assert.equal(await field('comment').inputValue(), 'memo-test')
    assert.equal(await field('name').evaluate(el => el.required), false)
    await click(/Добавь почту/)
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
    await page.locator('textarea').fill('Отключи фильтр')
    await click('Отправить')
    await page.getByRole('button', { name: 'Ромашка' }).waitFor()
    await click(/Покажи список/)
    assert.equal(await page.getByLabel('Поиск компаний').inputValue(), 'Лён')
    await click('Лён')
    await click('Новая компания')
    assert.equal(await field('name').inputValue(), 'name-test')
    assert.equal(await page.getByLabel('Поиск компаний').inputValue(), 'Лён')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    if (width === 1280) {
      await page.evaluate(() => {
        location.hash = 'broken'
      })
      await page.getByText(/Некорректная ссылка/).waitFor()
      assert.equal(await page.getByRole('button', { name: 'Отменить' }).isEnabled(), true)
      await page.locator('textarea').fill('Добавь адрес затем покажи список')
      await click('Отправить')
      await page.getByRole('button', { name: 'Применить' }).waitFor()
      await click('Отменить')
      await page.locator('textarea').fill('Верни комментарий')
      await field('comment').focus()
      await page.getByRole('button', { name: 'Отправить' }).evaluate(button => button.click())
      await page.locator('[data-extra]').waitFor({ state: 'detached' })
      await page.locator('.crm-leave-active').waitFor({ state: 'detached' })
      assert.equal(await field('comment').evaluate(el => el === document.activeElement), true)
      await page.locator('aside').getByText('Проверяю команду…').waitFor({ state: 'hidden' })
      await page.locator('section[aria-label="Пример компании"]').evaluate(el => el.scrollTop = 0)
      await field('name').evaluate((input) => {
        const cover = document.createElement('div')
        cover.id = 'cover'
        const rect = input.getBoundingClientRect()
        Object.assign(cover.style, { position: 'fixed', inset: rect.top + 'px auto auto ' + rect.left + 'px', width: rect.width + 'px', height: rect.height + 'px', zIndex: '1000' })
        document.body.append(cover)
      })
      await click('Проверить')
      await page.getByText(/Поле «Название» перекрыто/).waitFor()
      await page.locator('#cover').evaluate(el => el.remove())
      await click('Проверить')
      assert.equal(await page.getByText(/Поле «Название» перекрыто/).count(), 0)
    }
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
