// Run after building Play. No provider requests, no input values in the editor.
import { readFileSync } from 'node:fs'
import { deflateSync, inflateSync } from 'node:zlib'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

import { createJiti } from 'jiti'

const { buildAir } = createJiti(import.meta.url)('../docs/utils/buildAir.ts')
const { patterns } = buildAir('skills/b24-ui-air/references')
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium' })
try {
  for (const width of [390, 767, 768, 1440]) {
    const mobile = width < 1280
    const p = await b.newPage({ viewport: { width, height: 840 }, reducedMotion: mobile ? 'reduce' : 'no-preference' })
    const errors = []
    p.on('pageerror', e => errors.push(e.message))
    p.setDefaultTimeout(10000)
    let calls = 0
    let sample
    let reply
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
        sample = req.postDataJSON().sample
        assert.doesNotMatch(req.postData(), /local-271/)
        return route.fulfill({ json: { message: 'Подсказка', ...reply || { changes: [{ component: 'B24Input', field: 'placeholder', from: 'Имя', value: 'Новое имя' }] } } })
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
    await send('Проверь UX и исправь подсказку')
    await p.locator('#play-chat [role=status]').filter({ hasText: 'Готовлю ответ' }).waitFor({ state: 'hidden' })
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
    if (!mobile) assert.ok(sample?.width && sample.height, 'missing preview measurements')
    const toggle = p.locator('#play-chat-toggle')
    const open = async () => {
      if (await toggle.getAttribute('aria-expanded') !== 'true') await toggle.click()
      await p.locator('textarea[aria-label="Запрос"]:visible').first().waitFor()
    }
    const button = name => p.getByRole('button', { name, exact: true }).first()
    const fixture = async (link) => {
      await p.goto('about:blank')
      await p.goto('https://example.test' + link.replace('/play/', '/play/?view=preview'), { waitUntil: 'domcontentloaded' })
    }
    const buttons = '<template><B24Button label="OK" /><B24Button label="OK" /></template>'
    await fixture('/play/#' + deflateSync(JSON.stringify({ 'App.vue': buttons }), { level: 9 }).toString('base64'))
    const second = frame.getByText('OK', { exact: true }).nth(1)
    await second.waitFor()
    await open()
    const pick = button('Указать в примере')
    await pick.click()
    await p.getByText('Выберите компонент в примере').waitFor()
    await p.keyboard.press('Escape')
    await p.locator('[data-play-pick]:focus').waitFor()
    const marker = await second.evaluate(el => el.closest('button').getAttribute('data-play-node'))
    assert.ok(marker)
    await second.evaluate(el => el.closest('button').setAttribute('data-play-node', '0:34'))
    await pick.click()
    await p.getByText('Выберите компонент в примере').waitFor()
    await p.evaluate(() => Promise.allSettled(document.getAnimations().filter(a => a.effect.getTiming().iterations === 1).map(a => a.finished)))
    await second.click()
    await p.getByText(/Не удалось определить компонент/).filter({ visible: true }).first().waitFor()
    await second.evaluate((el, value) => el.closest('button').setAttribute('data-play-node', value), marker)
    await pick.click()
    await p.getByText('Выберите компонент в примере').waitFor()
    await p.evaluate(() => Promise.allSettled(document.getAnimations().filter(a => a.effect.getTiming().iterations === 1).map(a => a.finished)))
    await second.click()
    await p.getByText(/B24Button №2/).filter({ visible: true }).first().waitFor()
    assert.equal(calls, 1)
    await button('Выбрать компонент').click()
    await p.locator('[data-play-pick]:focus').waitFor()
    reply = { ops: [{ op: 'set', component: 'B24Button', index: 1, attributes: { label: 'label="Да"' } }] }
    await send('Измени подпись')
    await frame.getByText('Да', { exact: true }).waitFor()
    assert.equal(app(), buttons.replace('OK" /></template>', 'Да" /></template>'))
    await open()
    await button('Отменить').click()
    await second.waitFor()
    assert.equal(app(), buttons)
    await open()
    const select = p.getByRole('combobox', { name: 'Компонент для правки' }).filter({ visible: true }).first()
    await select.focus()
    await p.keyboard.press('Enter')
    await p.getByRole('option').first().and(p.locator('[data-highlighted]')).waitFor()
    await p.getByRole('listbox').evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)))
    await p.keyboard.press('End')
    await p.getByRole('option').last().and(p.locator('[data-highlighted]')).waitFor()
    await p.getByRole('option').last().press('Space')
    await p.getByText(/B24Button №2/).filter({ visible: true }).first().waitFor()
    await p.getByRole('listbox').waitFor({ state: 'hidden' })
    await select.filter({ hasText: '№2' }).waitFor()
    assert.match(await select.textContent(), /№2/)
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    console.log('picker', width)
    for (const id of ['directory', 'sidepanel']) {
      const directory = id === 'directory'
      await fixture(patterns.find(pattern => pattern.id === id).link)
      const text = name => frame.getByText(name, { exact: true }).first()
      const from = directory ? 'Изменить порядок' : 'Правила заказа'
      const value = 'Новая подпись'
      const node = directory ? frame.getByRole('textbox') : frame.getByRole('switch').first()
      if (directory) {
        await node.fill('а')
        await text(from).click()
        await text('Василёк').click()
        await text('Назад').click()
      } else {
        await text('Открыть правила').click()
        await text('Изменить').click()
        await text('Поднять «Согласование»').click()
      }
      const handle = await node.elementHandle()
      await handle.evaluate(el => el.focus())
      // Constrain a real scrolling container even on a tall viewport.
      const scroll = await handle.evaluateHandle((el) => {
        const container = el.closest('[role="dialog"]') || el.parentElement.parentElement.parentElement
        container.style.height = '52px'
        container.style.setProperty('min-height', '0', 'important')
        container.style.setProperty('max-height', '52px', 'important')
        container.style.overflow = 'auto'
        container.scrollTop = 13
        return container
      })
      const position = await scroll.evaluate(el => el.scrollTop)
      assert.ok(position > 0)
      const check = async () => {
        await handle.evaluate(el => el.ownerDocument.defaultView.focus())
        assert.equal(await scroll.evaluate(el => el.scrollTop), position)
        assert.ok(await handle.evaluate(el => el.isConnected && el.ownerDocument.activeElement === el))
        if (directory) {
          assert.equal(await node.inputValue(), 'а')
          assert.equal(await frame.locator('tbody button').first().getAttribute('aria-pressed'), 'true')
          assert.equal((await frame.locator('tbody button').first().textContent()).trim(), 'Василёк')
        } else {
          assert.equal(await node.getAttribute('aria-checked'), 'false')
          assert.ok(await frame.getByRole('dialog').isVisible())
        }
      }
      await check()
      await open()
      reply = { changes: [{ component: directory ? 'B24Button' : 'B24Slideover', field: directory ? 'label' : 'title', from, value }] }
      await send('Смени подпись')
      for (const [caption, action] of [[value], [from, 'Отменить'], [value, 'Повторить']]) {
        if (action) {
          await open()
          await button(action).click()
        }
        await text(caption).waitFor()
        await check()
      }
      console.log(id, width)
    }
    // The REPL transforms setup and template separately. An inline-only
    // compile test misses collisions between generated TS helpers.
    if (!mobile) {
      for (const { id, link } of patterns) {
        await fixture(link)
        await frame.locator('#app').waitFor()
        await frame.locator('[data-play-node]').first().waitFor({ state: 'attached' })
        console.log('Air', id)
      }
    }
    assert.deepEqual(errors, [])
    await p.close()
    console.log('OK', width)
  }
} finally {
  await b.close()
}
