/**
 * Встроенная форма Битрикс24 «Запрос на разработку»: чистая логика без Nuxt-рантайма
 * (компонент `DevRequestForm.vue` только вызывает эти функции).
 */

/** Внутренний адрес страницы с формой. Константа: ни модель, ни ответ сервера его не задают. */
export const DEV_REQUEST_PATH = '/dev-request/'

/** Сообщение из iframe с формой при отправке (iframe пересылает `b24:form:submit` через postMessage). */
export const FORM_SUBMIT_MESSAGE = 'b24:form:submit'

/** Сколько ждать баннер согласия (`window.BxConsent`), который плагин Метрики грузит асинхронно, мс. */
export const BANNER_WAIT_MS = 10_000

/** Цель Метрики при отправке формы. */
export const FORM_SUBMIT_GOAL = 'Dev Request Form Submitted'

/** Продукт и тип заявки для CRM (скрытые поля формы `%param_product%` / `%param_type%`), как у bx-shef/b24-js-sdk. */
export const FORM_PRODUCT = 'b24-ui'
export const FORM_TYPE = 'dev'

const ID_RE = /^[\w-]+$/

/** Домены порталов Битрикс24, с которых разрешено грузить скрипт формы. */
export const B24_HOST_ALLOWLIST = ['.bitrix24.com', '.bitrix24.by', '.bitrix24.ru', '.bitrix24.kz', '.bitrix24.tech'] as const

export interface B24FormConfig {
  scriptUrl?: unknown
  id?: unknown
  secret?: unknown
}

/** Идентификатор или секрет формы: только латиница, цифры, «-» и «_» (значение попадает в HTML iframe). */
export function isValidFormId(value: unknown): value is string {
  return typeof value === 'string' && ID_RE.test(value)
}

/** Адрес загрузчика: только https и хост из списка порталов Битрикс24, без учётных данных и кавычек. */
export function isAllowedB24Host(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== 'string' || /["'<>\\\s]/.test(rawUrl)) {
    return false
  }
  try {
    const url = new URL(rawUrl)
    if (url.protocol !== 'https:' || url.username || url.password) {
      return false
    }

    return B24_HOST_ALLOWLIST.some(suffix => url.hostname.endsWith(suffix))
  } catch {
    return false
  }
}

/** Годна ли настройка формы целиком (адрес из списка, id и секрет по шаблону). */
export function isFormConfigValid(config: B24FormConfig): config is { scriptUrl: string, id: string, secret: string } {
  return isAllowedB24Host(config.scriptUrl) && isValidFormId(config.id) && isValidFormId(config.secret)
}

/**
 * Состояние ворот согласия на cookie аналитики. Загрузчик формы пишет метки посетителя (`b24_crm_guest_*`),
 * поэтому без согласия форма не грузится:
 * - `load` — согласие дано;
 * - `ask` — баннер есть, согласия нет: можно открыть окно согласия;
 * - `unavailable` — баннера нет (скрипт не загружен, счётчик не подключён) или страница во фрейме: согласия нет, открыть окно нечем.
 */
export type FormGate = 'load' | 'ask' | 'unavailable'

export interface ConsentApi {
  granted: () => boolean
}

export function formGate(consent: ConsentApi | undefined, framed: boolean): FormGate {
  if (consent?.granted() === true) {
    return 'load'
  }

  return consent && !framed ? 'ask' : 'unavailable'
}

/** Цвет фона страницы в iframe по теме сайта. */
export const FORM_BACKGROUND = { light: '#ffffff', dark: '#1e2226' } as const

/**
 * Документ для `srcdoc`: официальная вставка формы Битрикс24 (маркер с загрузчиком внутри),
 * плюс пересылка отправки родителю. `null`, если настройка не годится.
 */
export function buildFormSrcdoc(config: B24FormConfig, theme: 'light' | 'dark', options: { isolated?: boolean } = {}): string | null {
  if (!isFormConfigValid(config)) {
    return null
  }
  const background = FORM_BACKGROUND[theme === 'dark' ? 'dark' : 'light']
  const close = '</' + 'script>'

  return '<!doctype html>'
    + '<meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1">'
    + `<style>*{box-sizing:border-box}body{margin:0;padding:0;background-color:${background}}</style>`
    + '<body>'
    // In an opaque sandbox even checking window.localStorage throws. Let the
    // official form take its storage-free path without granting origin access.
    + (options.isolated
      ? `<script>Object.defineProperties(window,{localStorage:{value:undefined},sessionStorage:{value:undefined}})${close}`
      : '')
    + `<script data-b24-form="inline/${config.id}/${config.secret}" data-skip-moving="true">`
    + `(function(w,d,u){var s=d.createElement('script');s.async=true;s.src=u+'?'+(Date.now()/180000|0);var h=d.getElementsByTagName('script')[0];h.parentNode.insertBefore(s,h);})(window,document,'${config.scriptUrl}');`
    + close
    + `<script>window.addEventListener('b24:form:init',function(e){var f=e&&e.detail&&e.detail.object;if(f&&typeof f.setProperty==='function'){`
    + `f.setProperty('product','${FORM_PRODUCT}');f.setProperty('type','${FORM_TYPE}');f.setProperty('param_product','${FORM_PRODUCT}');f.setProperty('param_type','${FORM_TYPE}')}})${close}`
    + `<script>document.addEventListener('b24:form:submit',function(){window.parent.postMessage('${FORM_SUBMIT_MESSAGE}','*')})${close}`
    + '</body>'
}

/** Своё ли это сообщение от iframe формы: источник — именно наш iframe, данные — ровно отметка отправки. */
export function isFormSubmitMessage(event: { data: unknown, source: unknown }, frameWindow: unknown): boolean {
  return event.data === FORM_SUBMIT_MESSAGE && frameWindow != null && event.source === frameWindow
}
