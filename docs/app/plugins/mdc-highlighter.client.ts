/**
 * Подсветка кода в браузере — сразу, без запроса `GET /api/_mdc/highlight?code=…` (#303).
 *
 * @nuxtjs/mdc в браузере шлёт весь код в адресе запроса: длинные примеры (button, select, badge…)
 * упираются в предел адреса, сервер отвечает 414, и только после этого MDC ставит в sessionStorage
 * `mdc-shiki-highlighter=browser` и подсвечивает сам (`runtime/highlighter/rehype-nuxt.js`).
 * Ставим эту отметку заранее: тот же путь, без лишнего запроса и ошибки в консоли.
 * На сервере подсветка по-прежнему идёт через свой маршрут — HTML страниц не меняется.
 */
const MDC_HIGHLIGHTER_KEY = 'mdc-shiki-highlighter'

export default defineNuxtPlugin({
  name: 'mdc-highlighter',
  enforce: 'pre',
  setup() {
    try {
      window.sessionStorage.setItem(MDC_HIGHLIGHTER_KEY, 'browser')
    } catch {
      // sessionStorage закрыт (приватный режим, политика) — MDC останется на запросе к серверу
    }
  }
})
