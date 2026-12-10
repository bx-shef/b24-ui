// Публичное демо: что видит посетитель при попытке задать вопрос. Код оператора не вводится.
// Запуск: node scripts/demo-shots.cjs
const { chromium } = require('playwright')
const fs = require('fs'), path = require('path')
const W = path.join(__dirname, '..')
const sites = { chat: 'https://chat.templates.bx-shef.by', 'chat-vue': 'https://chat-vue.templates.bx-shef.by' }
const views = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } }
;(async () => {
  const browser = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined })
  const log = []
  for (const [site, origin] of Object.entries(sites)) for (const [view, viewport] of Object.entries(views)) for (const theme of ['light', 'dark']) {
    if (theme === 'dark' && view === 'mobile') continue
    const context = await browser.newContext({ viewport, deviceScaleFactor: 2, colorScheme: theme, ignoreHTTPSErrors: true, isMobile: view === 'mobile', hasTouch: view === 'mobile' })
    const page = await context.newPage()
    const net = []
    page.on('response', async r => { const u = new URL(r.url()); if (u.pathname.startsWith('/api/') && r.request().method() !== 'GET' || /api\/(model|provider|session)/.test(u.pathname)) net.push({ method: r.request().method(), path: u.pathname.replace(/[0-9a-f-]{36}/, '<id>'), status: r.status(), body: (await r.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300) }) })
    const shot = name => page.screenshot({ path: path.join(W, 'shots', `demo-${site}-${view}-${theme}-${name}.png`) })
    await page.goto(origin + '/', { waitUntil: 'networkidle' })
    await page.waitForTimeout(800)
    const htmlClass = await page.evaluate(() => document.documentElement.className)
    await shot('1-home')
    const box = page.locator('textarea').first()
    await box.click()
    await box.fill('Привет! Для чего нужен Bitrix24 UI?')
    await page.keyboard.press('Enter')
    await page.waitForTimeout(3500)
    await shot('2-after-send')
    const visible = await page.evaluate(() => ({
      url: location.pathname.replace(/[0-9a-f-]{36}/, '<id>'),
      dialogs: [...document.querySelectorAll('[role=dialog]')].map(d => d.innerText.replace(/\s+/g, ' ').slice(0, 300)),
      toasts: [...document.querySelectorAll('[role=alert],[role=status],[data-sonner-toast],li[role=alert]')].map(d => d.innerText.replace(/\s+/g, ' ').slice(0, 300)).filter(Boolean),
      text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 900)
    }))
    // модальное окно доступа через кнопку (ключ/шестерёнка)
    await page.keyboard.press('Escape').catch(() => {})
    await page.waitForTimeout(300)
    const access = page.locator('button[aria-label="Доступ к модели"], button[aria-label="Настройки подключения к модели"]').first()
    let accessText = null
    if (await access.count()) { await access.click().catch(() => {}); await page.waitForTimeout(700); accessText = await page.evaluate(() => [...document.querySelectorAll('[role=dialog]')].map(d => d.innerText.replace(/\s+/g, ' ').slice(0, 300))); await shot('3-access-dialog') }
    log.push({ site, view, theme, htmlClass, net, visible, accessText })
    // убрать за собой диалог, созданный посетителем (chat-vue создаёт запись до проверки)
    const id = page.url().match(/chat\/([0-9a-f-]{36})/)?.[1]
    if (id) await page.evaluate(async id => { const t = document.cookie.match(/csrf-token=([^;]+)/)?.[1] || document.querySelector('meta[name=csrf-token]')?.content; await fetch('/api/chats/' + id, { method: 'DELETE', headers: { 'x-csrf-token': t, 'csrf-token': t } }) }, id)
    await context.close()
  }
  fs.writeFileSync(path.join(W, 'data', 'demo-ui.json'), JSON.stringify(log, null, 2))
  await browser.close()
  for (const l of log) console.log(l.site, l.view, l.theme, '|', l.htmlClass, '|', l.visible.url, '| dialogs:', JSON.stringify(l.visible.dialogs), '| toasts:', JSON.stringify(l.visible.toasts), '| net:', JSON.stringify(l.net.filter(n => n.method !== 'GET')), '| access:', JSON.stringify(l.accessText))
})()
