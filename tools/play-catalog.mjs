// After pnpm --dir playgrounds/repl build. No CDN, API keys or remote requests.
import { readFileSync, readdirSync } from 'node:fs'
import { chromium } from 'playwright-core'

const tags = readdirSync('src/runtime/components', { recursive: true })
  .filter(file => file.endsWith('.vue'))
  .map(file => (file.startsWith('prose') ? 'Prose' : 'B24') + file.split(/[/\\]/).at(-1).slice(0, -4))
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium' })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (url.host !== 'play.test') return route.abort()
    if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<script type="importmap">{"imports":{"vue":"/vue.js"}}</script><div id="app"></div>' })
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
    const app = createApp({
      setup: () => () => {
        const tag = current.value
        return h(app.component('B24App'), {}, () => {
          if (!tag) return
          if (tag === 'B24ModalDialogClose') return h(app.component('B24Modal'), { open: true, title: 'Окно' }, {
            body: () => h(app.component(tag), {}, () => h('button', 'Закрыть'))
          })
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
