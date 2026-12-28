import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_CORE ? resolve(process.env.PLAYWRIGHT_CORE) : 'playwright-core')
// Browser responses for chat writes are fulfilled in this context. The live
// provider status is checked separately by check-live-chats.sh.
const sampleText = 'Проверка сценария шаблона'
const replyText = 'Тестовый потоковый ответ'
const chatId = 'b24-template-smoke'

async function visit(page, origin, path = '/') {
  const response = await page.goto(new URL(path, origin).href, { waitUntil: 'domcontentloaded', timeout: 25000 })
  assert.equal(response?.status(), 200, path)
  assert.equal(new URL(response.url()).origin, origin, 'Unexpected redirect')
}

async function simulateChat(context, origin) {
  const messages = [{ id: 'question', role: 'user', parts: [{ type: 'text', text: sampleText }] }]
  const chunks = [
    { type: 'start', messageId: 'answer' },
    { type: 'text-start', id: 'text' },
    { type: 'text-delta', id: 'text', delta: replyText },
    { type: 'text-end', id: 'text' },
    { type: 'finish' }
  ]
  await context.route(new URL('/api/chats', origin).href, async (route) => {
    if (route.request().method() !== 'POST') return route.fallback()
    if (!route.request().postData()?.includes(sampleText)) return route.fulfill({ status: 422 })
    await route.fulfill({ json: { id: chatId } })
  })
  await context.route(new URL('/api/chats/' + chatId, origin).href, async (route) => {
    switch (route.request().method()) {
      case 'GET':
        await route.fulfill({ json: { id: chatId, title: sampleText, isOwner: true, visibility: 'private', messages } })
        break
      case 'POST':
        await route.fulfill({
          headers: { 'content-type': 'text/event-stream', 'x-vercel-ai-ui-message-stream': 'v1' },
          body: chunks.map(chunk => 'data: ' + JSON.stringify(chunk) + '\n\n').join('') + 'data: [DONE]\n\n'
        })
        break
      default:
        await route.fallback()
    }
  })
}

async function checkDashboard(page) {
  const group = page.getByRole('combobox', { name: 'Группировка отчёта' })
  await group.click()
  await page.getByRole('option', { name: 'По неделям' }).click()
  assert.match((await group.textContent()) ?? '', /По неделям/iu)
}

async function checkChat(page) {
  const composer = page.getByPlaceholder('Напишите сообщение…', { exact: true })
  await composer.fill(sampleText)
  await composer.press('Enter')
  await page.getByText(replyText, { exact: true }).waitFor()
}

const checks = {
  'starter': async (page) => {
    await page.getByRole('button', { name: /Starter — шаблоны/ }).click()
    await page.getByRole('menuitem', { name: 'Dashboard', exact: true }).waitFor()
  },
  'starter-vue': async (page) => {
    await page.getByRole('button', { name: 'Шаблоны Vue' }).click()
    await page.getByRole('menuitem', { name: 'Chat Vue' }).waitFor()
  },
  'dashboard': checkDashboard,
  'dashboard-vue': checkDashboard,
  'docs': async (page) => {
    await page.getByRole('button', { name: /Поиск по статьям/ }).filter({ visible: true }).first().click()
    await page.getByPlaceholder('Найти в документации').fill('Проверка молока', { timeout: 20000 })
    await page.getByRole('option').filter({ hasText: 'Приёмка поставки' }).first().click()
    await page.getByRole('heading', { name: 'Приёмка поставки', exact: true }).first().waitFor()
  },
  'landing': async (page, origin) => {
    await visit(page, origin, '/offers')
    await page.waitForFunction(() => {
      const app = document.querySelector('#__nuxt')?.__vue_app__
      return app && !app.config.globalProperties.$nuxt?.isHydrating
    })
    await page.locator('input[type=email]:visible').first().fill('scenario@example.test')
    await page.getByRole('button', { name: 'Отправить заявку', exact: true }).click()
    await page.getByRole('status').filter({ hasText: 'принята в браузере' }).waitFor()
  },
  'saas': async (page) => {
    await page.getByRole('link', { name: 'Сравнить тарифы', exact: true }).first().click()
    await page.getByRole('tab', { name: 'Год', exact: true }).click()
    await page.getByRole('link', { name: 'Выбрать «Бригада»' }).click()
    await page.getByText('Тариф «Бригада» · 590 BYN за год').waitFor()
  },
  'chat': checkChat,
  'chat-vue': checkChat,
  'calendar': async (page) => {
    await page.getByRole('button', { name: 'Новое событие', exact: true }).first().click()
    const name = page.getByPlaceholder('Замер завтра в 15:00')
    await name.fill(sampleText)
    assert.equal(await name.inputValue(), sampleText)
  },
  'editor': async (page) => {
    const editor = page.locator('.tiptap[contenteditable=true]')
    await editor.click()
    await page.keyboard.press('Control+End')
    await page.keyboard.press('Enter')
    await page.keyboard.insertText(sampleText)
    await page.getByRole('status').filter({ hasText: 'Черновик сохранён в этом браузере' }).waitFor()
    await page.reload({ waitUntil: 'domcontentloaded' })
    await editor.getByText(sampleText).waitFor()
  }
}

const matrix = process.env.TEMPLATE_MATRIX
  ? new Map(JSON.parse(process.env.TEMPLATE_MATRIX).map(row => [row.site, row.sha]))
  : null
if (process.env.GITHUB_ACTIONS === 'true') {
  assert.ok(matrix && /^[a-f0-9]{40}$/.test(process.env.GITHUB_SHA), 'Expected the build SHA and template matrix')
  assert.deepEqual([...matrix.keys()].sort(), Object.keys(checks).sort())
  assert.equal(process.argv.length, 2, 'CI must check the complete matrix')
}

async function verify(browser, site) {
  const origin = 'https://' + site + '.templates.bx-shef.by'
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' })
  try {
    if (matrix) {
      const build = await context.request.get(new URL('/template-build.json', origin).href, { timeout: 10000, maxRedirects: 0 })
      assert.equal(build.status(), 200, 'Template build metadata')
      const { template, sha, sourceSha, runId } = await build.json()
      assert.equal(runId, process.env.GITHUB_RUN_ID)
      assert.deepEqual([template, sha, sourceSha], [site, process.env.GITHUB_SHA, matrix.get(site)])
    }

    await context.route('**/*', async (route) => {
      const request = route.request()
      const url = new URL(request.url())
      if (request.isNavigationRequest() && url.origin !== origin) return route.abort()
      if (['GET', 'HEAD'].includes(request.method())) return route.continue()
      const contentQuery = site === 'docs' && request.method() === 'POST'
        && url.origin === origin && /^\/__nuxt_content\/[^/]+\/query$/.test(url.pathname)
      if (!contentQuery) return route.abort()
      const response = await route.fetch({ maxRedirects: 0 })
      if (response.status() >= 300 && response.status() < 400) return route.abort()
      await route.fulfill({ response })
    })
    if (checks[site] === checkChat) await simulateChat(context, origin)
    const page = await context.newPage()
    page.setDefaultTimeout(12000)
    await visit(page, origin)
    if (!site.endsWith('-vue')) {
      await page.waitForFunction(() => {
        const app = document.querySelector('#__nuxt')?.__vue_app__
        return app && !app.config.globalProperties.$nuxt?.isHydrating
      }, undefined, { timeout: 10000 })
    }
    const notice = page.getByRole('region', { name: 'О демонстрации', exact: true }).and(page.locator('.banner.demo-notice'))
    await notice.waitFor()
    assert.equal(await notice.count(), 1)
    const link = notice.getByRole('link', { name: 'Взять шаблон' })
    assert.equal(await link.getAttribute('href'), 'https://b24-ui.bx-shef.by/templates/#template-' + site)
    assert.ok((await link.boundingBox())?.height >= 44)
    await checks[site](page, origin)
    console.log('PASS', site)
  } finally {
    await context.close()
  }
}

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  chromiumSandbox: true
})
try {
  const sites = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(checks)
  for (const site of sites) assert.ok(Object.hasOwn(checks, site), site)
  const failures = []
  for (let index = 0; index < sites.length; index += 2) {
    const batch = sites.slice(index, index + 2)
    const results = await Promise.allSettled(batch.map(site => verify(browser, site)))
    for (const [i, result] of results.entries()) {
      if (result.status === 'rejected') failures.push(batch[i] + ': ' + result.reason.message)
    }
  }
  if (failures.length) throw new Error(failures.join('\n'))
} finally {
  await browser.close()
}
