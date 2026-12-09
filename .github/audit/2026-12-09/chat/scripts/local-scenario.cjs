// Локальный сценарий на сборке из исходников с ЗАГЛУШКОЙ провайдера (scripts/fake-provider.mjs).
// Запуск: node scripts/local-scenario.cjs <chat|chat-vue>
const { chromium } = require('playwright')
const fs = require('fs'), path = require('path')
const W = path.join(__dirname, '..')
const kind = process.argv[2]
const origin = kind === 'chat' ? 'http://127.0.0.1:4651' : 'http://127.0.0.1:4652'
const CODE = 'local-operator'
const steps = []
const sleep = ms => new Promise(r => setTimeout(r, ms))
const providerLog = () => { try { return fs.readFileSync(path.join(W, 'data', `provider-requests-${kind}.jsonl`), 'utf8').trim().split('\n').map(l => JSON.parse(l)) } catch { return [] } }

async function run() {
  const browser = await chromium.launch()
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: 'light' })
  const page = await context.newPage()
  const streams = []
  const pageErrors = []
  page.on('pageerror', e => pageErrors.push(e.message))
  page.on('request', r => { if (r.method() === 'POST' && /^\/api\/chats\/[^/]+$/.test(new URL(r.url()).pathname)) { const s = { body: r.postDataJSON(), done: false }; r.__s = s; streams.push(s) } })
  page.on('requestfinished', async r => { if (r.__s) { r.__s.done = true; r.__s.status = (await r.response())?.status() } })
  page.on('requestfailed', r => { if (r.__s) { r.__s.done = true; r.__s.failed = r.failure()?.errorText } })
  const shot = (name, p = page) => p.screenshot({ path: path.join(W, 'shots', `local-${kind}-${name}.png`) })
  const visible = (p = page) => p.evaluate(() => {
    const t = s => [...document.querySelectorAll(s)].map(d => d.innerText.replace(/\s+/g, ' ').trim().slice(0, 400)).filter(Boolean)
    return { path: location.pathname.replace(/[0-9a-f-]{36}/, '<id>'), toasts: t('[role=alert], li[data-state=open]'), dialogs: t('[role=dialog]'),
      lastAssistant: (document.querySelector('main') || document.body).innerText.replace(/\s+/g, ' ').slice(-500),
      buttons: [...document.querySelectorAll('form button, [data-slot=footer] button')].map(b => b.getAttribute('aria-label') || b.innerText.trim()).filter(Boolean) }
  })
  async function auth(p = page) {
    if (kind === 'chat') {
      await p.getByRole('button', { name: 'Настройки подключения к модели' }).first().click()
      await p.locator('[role=dialog] input[type=password]').fill(CODE)
      await p.getByRole('button', { name: 'Готово' }).click()
    } else {
      const s = await p.evaluate(() => fetch('/api/session').then(r => r.json()))
      if (s.operator) return
      await p.getByRole('button', { name: 'Доступ к модели' }).first().click()
      await p.getByLabel('Код доступа к модели').fill(CODE)
      await p.getByRole('button', { name: 'Подключиться' }).click()
    }
    await p.getByRole('dialog').waitFor({ state: 'hidden' })
  }
  async function send(text, { wait = 30000, p = page } = {}) {
    const before = streams.length
    const box = p.locator('textarea').last()
    await box.fill(text)
    await box.press('Enter')
    const t0 = Date.now()
    while (Date.now() - t0 < 8000 && streams.length === before) await sleep(100)
    if (wait) { while (Date.now() - t0 < wait && !(streams.length > before && streams.at(-1).done)) await sleep(150) ; await sleep(500) }
    return streams.length > before ? streams.at(-1) : null
  }
  async function step(name, fn) {
    const before = providerLog().length
    const record = { step: name }
    try { Object.assign(record, await fn() || {}) } catch (e) { record.failure = String(e.message).split('\n')[0] }
    try { record.visible = await visible() } catch {}
    record.providerRequests = providerLog().slice(before).map(r => r.event ? r : ({ n: r.n, path: r.path, model: r.body.model, stream: !!r.body.stream, messages: (r.body.messages || []).map(m => m.role + ':' + (typeof m.content === 'string' ? m.content : JSON.stringify(m.content) || '').slice(0, 60)), tools: (r.body.tools || []).map(t => t.function?.name) }))
    steps.push(record)
    console.log(JSON.stringify(record).slice(0, 1500))
  }

  await step('01 главная и ввод кода оператора', async () => { await page.goto(origin + '/', { waitUntil: 'networkidle' }); await auth(); await shot('01-home-authorized') })
  await step('02 создание беседы и первый потоковый ответ', async () => { const s = await send('Первый вопрос: назови столицу Франции'); await shot('02-first-answer'); return { client: s?.body, status: s?.status } })
  const chatUrl = page.url()
  await step('03 продолжение с контекстом', async () => { const s = await send('Второй вопрос: а Италии?'); await shot('03-followup'); return { client: s?.body } })
  await step('04 переключение модели', async () => {
    await page.getByLabel(kind === 'chat' ? 'Модель' : 'Выбрать модель').last().click()
    await page.getByRole('option', { name: 'stub-model-b' }).click()
    const s = await send('Третий вопрос после смены модели'); await shot('04-model-b'); return { clientModel: s?.body.model }
  })
  await step('05 остановка генерации', async () => {
    const s = await send('Длинный ответ #long', { wait: 0 })
    await sleep(2500); await shot('05a-streaming')
    const labels = (await visible()).buttons
    const stop = page.locator('form button[type=submit], form button').last()
    await stop.click()
    await sleep(1500); await shot('05b-stopped')
    const text = await page.evaluate(() => document.body.innerText)
    return { buttonsWhileStreaming: labels, streamDone: s?.done, failed: s?.failed, endedEarly: !text.includes('КОНЕЦ-ДЛИННОГО-ОТВЕТА'), wordsShown: (text.match(/Слово\d+/g) || []).length }
  })
  await step('06 повтор ответа (regenerate)', async () => {
    const before = streams.length
    await page.getByRole('button', { name: 'Повторить ответ' }).last().click({ timeout: 5000 })
    const t0 = Date.now(); while (Date.now() - t0 < 25000 && !(streams.length > before && streams.at(-1).done)) await sleep(200)
    await sleep(500); await shot('06-regenerated')
    const text = await page.evaluate(() => document.body.innerText)
    return { client: streams.at(-1)?.body, complete: text.includes('КОНЕЦ-ДЛИННОГО-ОТВЕТА') }
  })
  await step('07 Markdown, код, таблица', async () => { await send('Покажи разметку #markdown'); await sleep(1200); await shot('07-markdown'); return { rendered: await page.evaluate(() => ({ table: document.querySelectorAll('table').length, pre: document.querySelectorAll('pre').length, li: document.querySelectorAll('main li, article li').length, a: !!document.querySelector('a[href="https://example.com"]'), blockquote: document.querySelectorAll('blockquote').length, rawPipes: /\| --- \|/.test(document.body.innerText) })) } })
  await step('08 карточка погоды', async () => { await send('Какая погода в Бордо?'); await sleep(1500); await shot('08-weather') })
  await step('09 карточка диаграммы', async () => { await send('Построй диаграмму продаж'); await sleep(2000); await shot('09-chart'); return { svg: await page.evaluate(() => document.querySelectorAll('main svg, canvas').length) } })
  await step('10 перезагрузка страницы', async () => {
    await page.reload({ waitUntil: 'networkidle' }); await sleep(1000); await shot('10-after-reload')
    const info = await page.evaluate(() => ({ hasFirst: document.body.innerText.includes('Первый вопрос'), hasMarkdownTable: document.querySelectorAll('table').length, hasChart: document.body.innerText.includes('Продажи по месяцам') }))
    const s = await send('Вопрос после перезагрузки', { wait: 6000 })
    await sleep(500); await shot('10b-send-after-reload')
    return { ...info, sentWithoutReauth: Boolean(s), status: s?.status }
  })
  for (const [tag, label, waitMs] of [['#401', 'ошибка 401', 20000], ['#429', 'ошибка 429', 30000], ['#500', 'ошибка 500', 30000], ['#cut', 'обрыв потока', 20000]]) {
    await step('11 ' + label, async () => {
      await page.goto(chatUrl, { waitUntil: 'networkidle' }); await auth().catch(() => {})
      const s = await send('Проверка ' + tag, { wait: waitMs }); await sleep(1500); await shot('11-error-' + tag.slice(1))
      return { status: s?.status, done: s?.done, failed: s?.failed }
    })
  }
  await step('12 ошибка 500 один раз и повтор', async () => {
    await page.goto(chatUrl, { waitUntil: 'networkidle' }); await auth().catch(() => {})
    await send('Проверка #500once', { wait: 30000 }); await sleep(1000)
    const v = await visible()
    const before = streams.length
    const retry = page.getByRole('button', { name: /Повторить/ }).last()
    await retry.click({ timeout: 5000 })
    const t0 = Date.now(); while (Date.now() - t0 < 20000 && !(streams.length > before && streams.at(-1).done)) await sleep(200)
    await sleep(800); await shot('12-retry-after-error')
    return { toastsBeforeRetry: v.toasts, retryBody: streams.at(-1)?.body, retryStatus: streams.at(-1)?.status }
  })
  await step('13 провайдер не отвечает (таймаут), 15 с', async () => {
    await page.goto(chatUrl, { waitUntil: 'networkidle' }); await auth().catch(() => {})
    const s = await send('Проверка #hang', { wait: 0 }); await sleep(15000); await shot('13-hang-15s')
    const v = await visible()
    await page.locator('form button').last().click(); await sleep(1000)
    return { after15s: { done: s?.done, toasts: v.toasts, tail: v.lastAssistant.slice(-120) } }
  })
  await step('14 история бесед: вторая беседа и боковая панель', async () => {
    await page.goto(origin + '/', { waitUntil: 'networkidle' }); await auth().catch(() => {})
    await send('Вторая беседа: привет'); await sleep(1200)
    const api = await page.evaluate(() => fetch('/api/chats').then(r => r.json()))
    await shot('14-history-sidebar')
    return { chats: api.map(c => c.title || c.label) }
  })
  await context.storageState({ path: path.join(W, 'run', `state-${kind}.json`) })
  // тёмная тема и телефон — та же анонимная сессия
  for (const [name, opts] of [['desktop-dark', { viewport: { width: 1440, height: 900 }, colorScheme: 'dark' }], ['mobile-light', { viewport: { width: 390, height: 844 }, colorScheme: 'light', isMobile: true, hasTouch: true }], ['mobile-dark', { viewport: { width: 390, height: 844 }, colorScheme: 'dark', isMobile: true, hasTouch: true }]]) {
    await step('15 ' + name, async () => {
      const c = await browser.newContext({ ...opts, deviceScaleFactor: 2, storageState: path.join(W, 'run', `state-${kind}.json`) })
      const p = await c.newPage()
      p.on('request', r => { if (r.method() === 'POST' && /^\/api\/chats\/[^/]+$/.test(new URL(r.url()).pathname)) { const s = { body: r.postDataJSON(), done: false }; r.__s = s; streams.push(s) } })
      p.on('requestfinished', r => { if (r.__s) r.__s.done = true })
      await p.goto(chatUrl, { waitUntil: 'networkidle' }); await sleep(800)
      const cls = await p.evaluate(() => document.documentElement.className)
      await shot('15-' + name + '-conversation-bottom', p)
      for (const [label, file] of [['Продажи по месяцам', 'chart'], ['Разметка из заглушки', 'markdown']]) {
        await p.getByText(label).first().scrollIntoViewIfNeeded().catch(() => {}); await sleep(500); await shot('15-' + name + '-' + file, p)
      }
      let sent = null
      if (name !== 'desktop-dark') { await auth(p).catch(() => {}); sent = await send('Вопрос с телефона ' + name, { p }); await sleep(800); await shot('15-' + name + '-sent', p) }
      await p.goto(origin + '/', { waitUntil: 'networkidle' }); await sleep(600); await shot('15-' + name + '-home', p)
      await c.close()
      return { htmlClass: cls, sent: sent && { status: sent.done } }
    })
  }
  fs.writeFileSync(path.join(W, 'data', `local-${kind}-scenario.json`), JSON.stringify({ kind, origin, note: 'Провайдер — заглушка scripts/fake-provider.mjs, не языковая модель', pageErrors, steps, clientStreamRequests: streams.map(s => ({ body: s.body, status: s.status, failed: s.failed })) }, null, 2))
  await browser.close()
}
run().catch(e => { console.error(e); process.exit(1) })
