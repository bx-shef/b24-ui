// Run after building Play. No provider requests, no input values in the editor.
import { readFileSync } from 'node:fs'
import { deflateSync, inflateSync } from 'node:zlib'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium' })
try {
  for (const width of [1440, 390]) {
    const mobile = width === 390
    const p = await b.newPage({ viewport: { width, height: 840 }, reducedMotion: mobile ? 'reduce' : 'no-preference' })
    const errors = []
    p.on('pageerror', e => errors.push(e.message))
    p.setDefaultTimeout(10000)
    let calls = 0
    await p.route('**/*', async (route) => {
      const req = route.request()
      const u = new URL(req.url())
      const headers = { 'Access-Control-Allow-Origin': '*' }
      if (u.host === 'esm.sh' && u.pathname.includes('/vue@3/')) return route.fulfill({ path: 'node_modules/vue/dist/vue.esm-browser.js', headers })
      if (u.host === 'cdn.jsdelivr.net') return route.fulfill({ contentType: 'application/javascript', body: '' })
      if (u.host !== 'example.test') return route.abort()
      if (u.pathname === '/api/ai/play') {
        if (req.method() === 'GET') return route.fulfill({ json: { enabled: true, vision: false } })
        calls++
        assert.doesNotMatch(req.postData(), /local-271/)
        return route.fulfill({ json: { message: 'Подсказка', changes: [{ component: 'B24Input', field: 'placeholder', from: 'Имя', value: 'Новое имя' }] } })
      }
      if (!u.pathname.startsWith('/play/')) return route.abort()
      const body = readFileSync('playgrounds/repl/dist/' + (u.pathname.slice(6) || 'index.html'))
      return route.fulfill({ body, headers, contentType: u.pathname.endsWith('.js') ? 'application/javascript' : u.pathname.endsWith('.css') ? 'text/css' : 'text/html' })
    })
    const code = `<script setup lang="ts">
import { ref } from 'vue'
const text = ref('')
</script>
<template><B24Input v-model="text" placeholder="Имя" /><p>{{ text }}</p></template>`
    const link = deflateSync(JSON.stringify({ 'App.vue': code }), { level: 9 }).toString('base64')
    await p.goto('https://example.test/play/?view=preview#' + link, { waitUntil: 'domcontentloaded' })
    const notice = p.getByRole('note').filter({ hasText: 'экспериментальная функция' })
    await notice.waitFor()
    assert.equal(await p.locator('a[href*="studio=company"]').count(), 0)
    assert.ok(await notice.evaluate(el => el.getBoundingClientRect().top === 0 && el.scrollWidth <= el.clientWidth))
    const frame = p.frameLocator('iframe').first()
    const input = frame.getByPlaceholder('Имя', { exact: true })
    await input.fill('local-271')
    const handle = await input.elementHandle()
    assert.equal(await handle.evaluate(el => el.ownerDocument.defaultView.origin), 'null')
    await p.locator('#play-chat-toggle').click()
    const send = async (text) => {
      await p.locator('textarea[aria-label="Запрос"]:visible').first().fill(text)
      await p.getByRole('button', { name: 'Отправить', exact: true }).first().click()
    }
    await send('Поменяй подсказку')
    await frame.getByPlaceholder('Новое имя').waitFor()
    assert.equal(await handle.evaluate(el => el.isConnected && el.value), 'local-271')
    const app = () => JSON.parse(inflateSync(Buffer.from(p.url().split('#')[1], 'base64')))['App.vue']
    assert.equal(app(), code.replace('Имя', 'Новое имя'))
    if (mobile) await p.locator('footer').getByText('Отменить', { exact: true }).click()
    else await send('Верни как было')
    await input.waitFor()
    assert.equal(await handle.evaluate(el => el.isConnected && el.value), 'local-271')
    assert.equal(app(), code)
    assert.equal(calls, 1)
    assert.deepEqual(errors, [])
    await p.close()
    console.log('OK', width)
  }
} finally {
  await b.close()
}
