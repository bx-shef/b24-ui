// After pnpm --dir playgrounds/repl build. No CDN, API keys or remote requests.
import { readFileSync, readdirSync } from 'node:fs'
import { createJiti } from 'jiti'
import { compileTemplate, parse } from 'vue/compiler-sfc'
import { chromium } from 'playwright-core'

const tags = readdirSync('src/runtime/components', { recursive: true })
  .filter(file => file.endsWith('.vue'))
  .map(file => (file.startsWith('prose') ? 'Prose' : 'B24') + file.split(/[/\\]/).at(-1).slice(0, -4))
const jiti = createJiti(import.meta.url)
const { playInventory } = jiti('../docs/utils/playInventory.ts')
const { renderPlayAnswer } = jiti('../docs/server/utils/playAssistant.ts')
const inventory = new Map(Object.entries(playInventory('src/runtime/components')))
const examples = new Map()
for (const component of ['B24EditorToolbar', 'B24ModalDialogClose']) {
  const { code } = renderPlayAnswer(JSON.stringify({ message: 'Проверка', items: [{ component }] }), false, inventory)
  const result = compileTemplate({ id: component, filename: 'App.vue', source: parse(code).descriptor.template.content })
  if (result.errors.length) throw result.errors[0]
  examples.set('/' + component + '.js', result.code)
}
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium' })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (url.host !== 'play.test') return route.abort()
    if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<script type="importmap">{"imports":{"vue":"/vue.js"}}</script><div id="app"></div>' })
    if (examples.has(url.pathname)) return route.fulfill({ contentType: 'text/javascript', body: examples.get(url.pathname) })
    if (!/^\/(?:vue|bitrix24-b24ui[\w.-]*)\.js$/.test(url.pathname)) return route.abort()
    const path = url.pathname === '/vue.js' ? 'node_modules/vue/dist/vue.esm-browser.prod.js' : 'playgrounds/repl/dist' + url.pathname
    return route.fulfill({ contentType: 'text/javascript', body: readFileSync(path) })
  })
  await page.goto('http://play.test/')
  const failed = await page.evaluate(async (names) => {
    window.process = { env: { NODE_ENV: 'production' } }
    const { createApp, h, nextTick, shallowRef } = await import('/vue.js')
    const { install } = await import('/bitrix24-b24ui.js')
    const current = shallowRef('')
    const failures = []
    const fixtures = {
      B24ChatMessage: { id: '1', role: 'user', parts: [{ type: 'text', text: 'Привет' }] },
      B24ChatShimmer: { text: 'Пример' },
      B24Icon: { name: 'i-bx24-outline-check-l' },
      B24PromoModal: { title: 'Окно' },
      B24PricingTable: { tiers: [], sections: [] },
      B24Timeline: { items: [] },
      B24Stepper: { items: [{ title: 'Шаг' }] },
      B24LocaleSelect: { modelValue: 'ru', locales: [] }
    }
    const generated = {
      B24EditorToolbar: { render: (await import('/B24EditorToolbar.js')).render },
      B24ModalDialogClose: { render: (await import('/B24ModalDialogClose.js')).render }
    }
    const app = createApp({
      setup: () => () => {
        const tag = current.value
        return h(app.component('B24App'), {}, () => {
          if (!tag) return
          if (generated[tag]) return h(generated[tag])
          if (tag.endsWith('MenuContent')) return h(app.component(tag.slice(0, -7)), { items: [{ label: 'Меню' }] }, () => h('button', 'Меню'))
          return h(app.component(tag), fixtures[tag] || {})
        })
      }
    })
    install(app)
    app.config.errorHandler = error => failures.push(current.value + ': ' + error.message)
    app.mount('#app')
    for (const tag of names) {
      if (!app.component(tag)) failures.push('Missing ' + tag)
      current.value = tag
      await nextTick()
      if (tag === 'B24ModalDialogClose') {
        const trigger = document.querySelector('button')
        if (!trigger) failures.push('Missing open button')
        trigger?.click()
        await new Promise(resolve => setTimeout(resolve, 100))
        const close = [...document.querySelectorAll('button')].find(button => button.textContent.includes('Закрыть'))
        if (!close) failures.push('Missing generated close button')
        close?.click()
        await new Promise(resolve => setTimeout(resolve, 300))
        if (close?.isConnected) failures.push('Dialog did not close')
      }
      if (tag === 'B24EditorToolbar') {
        await new Promise(resolve => setTimeout(resolve, 100))
        if (!document.querySelector('[role="toolbar"]')) failures.push('Missing toolbar')
        if (!document.querySelector('.tiptap')) failures.push('Missing generated editor')
      }
      current.value = ''
      await nextTick()
    }
    app.unmount()
    return failures
  }, tags)
  if (errors.length || failed.length) throw new Error([...errors, ...failed].join('\n'))
  console.log(`Mounted ${tags.length} Play components`)
} finally {
  await browser.close()
}
