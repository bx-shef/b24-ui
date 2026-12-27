// After pnpm --dir playgrounds/repl build. No CDN, API keys or remote requests.
import { readFileSync } from 'node:fs'
import { createJiti } from 'jiti'
import { compileScript, parse } from 'vue/compiler-sfc'
import { chromium } from 'playwright-core'

import ts from 'typescript'
import assert from 'node:assert/strict'

const { buildAir } = createJiti(import.meta.url)('../docs/utils/buildAir.ts')
const { patterns } = buildAir('skills/b24-ui-air/references')
const examples = new Map()
for (const { code, id } of patterns) {
  const result = compileScript(parse(code).descriptor, { id, inlineTemplate: true })
  examples.set('/' + id + '.js', ts.transpileModule(result.content, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext } }).outputText)
}
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium' })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (url.host !== 'play.test') return route.abort()
    if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><link rel="stylesheet" href="/bitrix24-b24ui.css"><script type="importmap">{"imports":{"vue":"/vue.js"}}</script><div id="app"></div>' })
    if (url.pathname === '/bitrix24-b24ui.css') return route.fulfill({ contentType: 'text/css', body: readFileSync('playgrounds/repl/dist/bitrix24-b24ui.css') })
    if (examples.has(url.pathname)) return route.fulfill({ contentType: 'text/javascript', body: examples.get(url.pathname) })
    if (!/^\/(?:vue|bitrix24-b24ui[\w.-]*)\.js$/.test(url.pathname)) return route.abort()
    const path = url.pathname === '/vue.js' ? 'node_modules/vue/dist/vue.esm-browser.prod.js' : 'playgrounds/repl/dist' + url.pathname
    return route.fulfill({ contentType: 'text/javascript', body: readFileSync(path) })
  })
  page.setDefaultTimeout(6000)
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  const click = name => page.getByText(name, { exact: true }).first().click()
  for (const { id } of patterns) {
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('http://play.test/')
      await page.evaluate(async (name) => {
        window.process = { env: { NODE_ENV: 'production' } }
        const { createApp, h } = await import('/vue.js')
        const { install, useToast } = await import('/bitrix24-b24ui.js')
        window.useToast = useToast
        const { default: Example } = await import('/' + name + '.js')
        const app = createApp({ render: () => h(app.component('B24App'), {}, () => h(Example)) })
        install(app)
        app.mount('#app')
      }, id)
      console.log(id, width)
      assert.deepEqual(errors, [])
      switch (id) {
        case 'confirmation': {
          const dialog = page.getByRole('dialog').or(page.getByRole('alertdialog'))
          const result = page.getByText('Удаление подтверждено только в примере.')
          for (const action of ['Отмена', 'Escape', 'Удалить копию']) {
            await click('Удаление копии')
            await dialog.waitFor()
            if (action === 'Escape') await page.keyboard.press('Escape')
            else await click(action)
            await dialog.waitFor({ state: 'hidden' })
            assert.equal(await result.isVisible(), action === 'Удалить копию')
          }
          break
        }
        case 'sidepanel': {
          await click('Открыть правила')
          await click('Изменить')
          await click('Поднять «Согласование»')
          const panel = await page.getByRole('dialog').elementHandle()
          for (const w of [768, 767, 320, width]) {
            await page.setViewportSize({ width: w, height: 800 })
            await panel.evaluate(element => Promise.all(element.getAnimations().map(animation => animation.finished)))
            const box = await panel.boundingBox()
            assert.ok(box && Math.abs(box.x + box.width - w) < 2, JSON.stringify(box))
            assert.ok(w < 768 ? box.x === 0 && box.y > 0 : box.x > 0 && box.y === 16, JSON.stringify(box))
            assert.equal(await page.getByRole('switch').first().getAttribute('aria-checked'), 'false')
          }
          await page.keyboard.press('Escape')
          await click('Продолжить')
          await click('Отменить')
          assert.equal(await page.getByRole('switch').first().getAttribute('aria-checked'), 'true')
          const trigger = page.getByRole('button', { name: 'Открыть правила' })
          await page.keyboard.press('Escape')
          await page.getByRole('dialog').waitFor({ state: 'hidden' })
          await page.waitForFunction(el => document.activeElement === el, await trigger.elementHandle())
          await page.keyboard.press('Enter')
          await click('Изменить')
          await page.getByRole('button', { name: 'Поднять «Согласование»' }).focus()
          await page.keyboard.press('Enter')
          await click('Сохранить')
          await page.keyboard.press('Escape')
          await page.getByRole('dialog').waitFor({ state: 'hidden' })
          await trigger.click()
          assert.equal(await page.getByRole('switch').first().getAttribute('aria-checked'), 'false')
          break
        }
        case 'company': {
          const phone = page.locator('form input:not([required])')
          await phone.fill('local-271')
          await click('Поменять порядок')
          assert.equal(await page.locator('form input').first().inputValue(), 'local-271')
          await click('Проверить')
          await page.getByText('Введите название').first().waitFor()
          assert.ok(await page.locator('input[required]').evaluate(el => el === document.activeElement))
          break
        }
        case 'directory': {
          const filter = page.getByRole('textbox')
          await filter.fill('а')
          await click('Изменить порядок')
          await click('Василёк')
          await click('Назад')
          assert.equal(await page.locator('tbody button').first().getAttribute('aria-pressed'), 'true')
          assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), 'Василёк')
          await filter.fill('нет такой компании')
          await click('Нет совпадений. Сбросить поиск')
          assert.equal(await filter.inputValue(), '')
          break
        }
        case 'catalog':
          await click('Каталог')
          await page.getByPlaceholder('Поиск').fill('Поч')
          await click('Почта')
          assert.equal(await page.evaluate(() => document.activeElement.tagName), 'H2')
          await click('Назад')
          assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), 'Почта')
          assert.equal(await page.getByPlaceholder('Поиск').inputValue(), 'Поч')
          break
        case 'promo':
          await click('Офисы')
          await click('Выбрать')
          await page.getByRole('status').filter({ hasText: 'Офисы' }).first().waitFor()
          break
        case 'accents':
          await click('Переведи')
          assert.equal(await page.locator('textarea').inputValue(), 'Переведи')
          break
        case 'limits':
          await click('Лимиты · 74%')
          await click('Неделя · 0%')
          await page.getByRole('progressbar', { name: 'Остаток за период Неделя' }).waitFor()
          await page.keyboard.press('Escape')
          await click('Уведомить')
          await page.getByText('Отчёт готов').first().waitFor()
          break
        case 'composer':
          await page.locator('textarea').first().fill('Привет')
          await page.getByLabel('Режим').selectOption('Роль')
          await page.locator('textarea').first().press('Enter')
          await click('Завершить ответ')
          await page.getByText(/Роль · Привет/).first().waitFor()
          break
        case 'voice': {
          const at = time => page.evaluate((ms) => {
            performance.now = () => ms
          }, time)
          await at(0)
          await click('Имитировать запись')
          await at(2200)
          await click('Пауза')
          const elapsed = page.getByText(/^\d+ с$/)
          assert.equal(await elapsed.textContent(), '2 с')
          await at(7200)
          assert.equal(await elapsed.textContent(), '2 с')
          await click('Продолжить')
          await at(8400)
          await click('Стоп')
          assert.equal(await elapsed.textContent(), '3 с')
          await page.getByText('Проверка', { exact: true }).waitFor()
          await click('Вставить текст')
          await click('Отменить вставку')
          assert.equal(await page.locator('textarea').inputValue(), '')
          break
        }
        case 'roles':
          await click('Добавить роль')
          await page.getByPlaceholder('Инструкция').fill('Проверяй')
          await click('Далее')
          await click('Назад')
          assert.equal(await page.getByPlaceholder('Инструкция').inputValue(), 'Проверяй')
          break
        case 'scenarios':
          await click('Библиотека')
          await click('Работа')
          await page.getByRole('button', { name: 'План', exact: true }).click()
          if (width === 390) {
            await click('Назад')
            await page.getByRole('button', { name: 'План', exact: true }).click()
          }
          await click('Изменить')
          await page.getByLabel('Текст', { exact: true }).fill('Новый план')
          await click('Сохранить')
          await click('Добавить')
          assert.equal(await page.getByLabel('Инструкция').inputValue(), 'Новый план ')
          await page.getByLabel('Шаблон').selectOption('План')
          await click('Вставить')
          assert.equal(await page.getByLabel('Инструкция').inputValue(), 'Новый план Новый план ')
          await click('Расписание')
          assert.ok(await page.getByRole('button', { name: 'Создать' }).isDisabled())
          break
        case 'call':
          await click('15 с')
          assert.equal(await page.getByLabel('Позиция').inputValue(), '15')
          break
        default: throw new Error('Missing scenario ' + id)
      }
      assert.deepEqual(errors, [])
    }
  }
} finally {
  await browser.close()
}
