// CHROME_PATH=/usr/bin/chromium node test/smoke/docs-chat-tabs.mjs http://127.0.0.1:3000
import assert from 'node:assert/strict'
import { setTimeout } from 'node:timers/promises'
import { chromium } from 'playwright-core'

const site = process.argv[2]
assert.ok(site, 'Укажите адрес сайта документации')

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })

try {
  const context = await browser.newContext({
    ignoreHTTPSErrors: true,
    viewport: { width: 1440, height: 880 }
  })
  const first = await context.newPage()
  const second = await context.newPage()
  const requests = []

  await context.addInitScript(() => localStorage.setItem('chat-open', 'true'))
  await context.route('**/api/ai/status', route => route.fulfill({ json: { enabled: true } }))
  await context.route('**/api/ai', async (route) => {
    const origin = route.request().frame().page() === first ? 'first' : 'second'
    requests.push(origin)
    // При регрессии вторая вкладка успевает ответить, пока первая ещё ждёт.
    if (origin === 'first') await setTimeout(1000)

    const events = [
      { type: 'start', messageId: `reply-${origin}` },
      { type: 'text-start', id: 'text' },
      { type: 'text-delta', id: 'text', delta: `Ответ QA ${origin}` },
      { type: 'text-end', id: 'text' },
      { type: 'finish', finishReason: 'stop' }
    ]
    await route.fulfill({
      headers: { 'Content-Type': 'text/event-stream', 'x-vercel-ai-ui-message-stream': 'v1' },
      body: events.map(event => `data: ${JSON.stringify(event)}\n\n`).join('') + 'data: [DONE]\n\n'
    })
  })

  const path = new URL('/docs/components/button/', site).href
  await Promise.all([first.goto(path), second.goto(path)])
  for (const page of [first, second]) {
    await page.locator('aside.vsk-chat').getByPlaceholder('Спросите о Bitrix24 UI…').waitFor()
  }

  await first.getByRole('button', { name: 'Объяснить с AI', exact: true }).click()

  for (const page of [first, second]) {
    const chat = page.locator('aside.vsk-chat')
    await chat.getByText('Ответ QA first', { exact: true }).waitFor()
  }

  assert.deepEqual(requests, ['first'], 'Один вопрос должна отправить только первая вкладка')
  for (const page of [first, second]) {
    const answers = page.locator('aside.vsk-chat [data-slot="content"]').filter({ hasText: 'Ответ QA' })
    assert.deepEqual(await answers.allTextContents(), ['Ответ QA first'])
  }
  console.log('Один запрос и один ответ в обеих вкладках')
} finally {
  await browser.close()
}
