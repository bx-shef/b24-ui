import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import {
  B24_HOST_ALLOWLIST,
  FORM_BACKGROUND,
  FORM_PRODUCT,
  FORM_SUBMIT_MESSAGE,
  FORM_TYPE,
  buildFormSrcdoc,
  formGate,
  isAllowedB24Host,
  isFormConfigValid,
  isFormSubmitMessage,
  isValidFormId
} from '../../docs/shared/devRequestForm'

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf-8')

const OK = { scriptUrl: 'https://cdn-ru.bitrix24.by/b37817748/crm/form/loader_1.js', id: '1', secret: '3c735r' }

describe('docs dev-request form: хост загрузчика', () => {
  it.each(B24_HOST_ALLOWLIST)('принимает https и хост *%s', (suffix) => {
    expect(isAllowedB24Host(`https://cdn.example${suffix}/b1/crm/form/loader_1.js`)).toBe(true)
  })

  it.each([
    'http://cdn-ru.bitrix24.by/loader.js',
    'https://evil.example/loader.js',
    'https://bitrix24.by.evil.example/loader.js',
    'https://evilbitrix24.by.example/x.js',
    'https://user:pass@cdn-ru.bitrix24.by/x.js',
    'https://cdn-ru.bitrix24.by/x.js\'+alert(1)+\'',
    'https://cdn-ru.bitrix24.by/x".js',
    'https://cdn-ru.bitrix24.by/<x>.js',
    'javascript:alert(1)',
    '//cdn-ru.bitrix24.by/x.js',
    '',
    undefined,
    null,
    42
  ])('отклоняет %j', (url) => {
    expect(isAllowedB24Host(url)).toBe(false)
  })
})

describe('docs dev-request form: id и секрет', () => {
  it.each(['1', '3c735r', 'a_b-C9'])('принимает %j', v => expect(isValidFormId(v)).toBe(true))
  it.each(['', 'a b', 'a"b', 'a\'b', '1;2', '<s>', 'а1', undefined, 1, null])('отклоняет %j', v => expect(isValidFormId(v)).toBe(false))

  it('настройка годна только целиком', () => {
    expect(isFormConfigValid(OK)).toBe(true)
    expect(isFormConfigValid({ ...OK, id: '1"' })).toBe(false)
    expect(isFormConfigValid({ ...OK, secret: '' })).toBe(false)
    expect(isFormConfigValid({ ...OK, scriptUrl: 'https://evil.example/x.js' })).toBe(false)
  })
})

describe('docs dev-request form: ворота согласия', () => {
  const granted = { granted: () => true }
  const denied = { granted: () => false }

  it('согласие дано — форма грузится (даже во фрейме)', () => {
    expect(formGate(granted, false)).toBe('load')
    expect(formGate(granted, true)).toBe('load')
  })

  it('согласия нет — не грузится: с баннером предлагаем окно, без баннера и во фрейме — только пояснение', () => {
    expect(formGate(denied, false)).toBe('ask')
    expect(formGate(denied, true)).toBe('unavailable')
    expect(formGate(undefined, false)).toBe('unavailable')
    expect(formGate(undefined, true)).toBe('unavailable')
  })

  it('granted() должен вернуть именно true', () => {
    expect(formGate({ granted: () => 'yes' as unknown as boolean }, false)).toBe('ask')
  })
})

describe('docs dev-request form: srcdoc', () => {
  it('содержит маркер формы, загрузчик и пересылку отправки', () => {
    const doc = buildFormSrcdoc(OK, 'dark')!
    expect(doc).toContain('data-b24-form="inline/1/3c735r"')
    expect(doc).toContain(`'${OK.scriptUrl}'`)
    expect(doc).toContain(`postMessage('${FORM_SUBMIT_MESSAGE}'`)
    expect(doc).toContain(`background-color:${FORM_BACKGROUND.dark}`)
  })

  it('передаёт в CRM продукт и тип через setProperty в b24:form:init', () => {
    const doc = buildFormSrcdoc(OK, 'light')!
    expect(FORM_PRODUCT).toBe('b24-ui')
    expect(FORM_TYPE).toBe('dev')
    expect(doc).toContain('b24:form:init')
    for (const [name, value] of [['product', 'b24-ui'], ['type', 'dev'], ['param_product', 'b24-ui'], ['param_type', 'dev']]) {
      expect(doc).toContain(`setProperty('${name}','${value}')`)
    }
  })

  it('фон зависит от темы', () => {
    expect(buildFormSrcdoc(OK, 'light')).toContain(`background-color:${FORM_BACKGROUND.light}`)
    expect(buildFormSrcdoc(OK, 'light')).not.toContain(FORM_BACKGROUND.dark)
  })

  it('негодная настройка — документа нет', () => {
    expect(buildFormSrcdoc({ ...OK, scriptUrl: 'https://evil.example/x.js' }, 'light')).toBeNull()
    expect(buildFormSrcdoc({ ...OK, id: '1"><script>' }, 'light')).toBeNull()
  })
})

describe('docs dev-request form: сообщение об отправке', () => {
  const frame = {}

  it('только от своего iframe и с точной отметкой', () => {
    expect(isFormSubmitMessage({ data: FORM_SUBMIT_MESSAGE, source: frame }, frame)).toBe(true)
    expect(isFormSubmitMessage({ data: FORM_SUBMIT_MESSAGE, source: {} }, frame)).toBe(false)
    expect(isFormSubmitMessage({ data: 'other', source: frame }, frame)).toBe(false)
    expect(isFormSubmitMessage({ data: FORM_SUBMIT_MESSAGE, source: null }, null)).toBe(false)
    expect(isFormSubmitMessage({ data: FORM_SUBMIT_MESSAGE, source: undefined }, undefined)).toBe(false)
  })
})

describe('docs dev-request form: проводка', () => {
  it('параметры формы — в runtimeConfig.public с ENV', () => {
    const cfg = read('docs/nuxt.config.ts')
    expect(cfg).toMatch(/b24FormScriptUrl: process\.env\.NUXT_PUBLIC_B24_FORM_SCRIPT_URL \|\| 'https:\/\/cdn-ru\.bitrix24\.by\/b37817748\/crm\/form\/loader_1\.js'/)
    expect(cfg).toMatch(/b24FormId: process\.env\.NUXT_PUBLIC_B24_FORM_ID \|\| '1'/)
    expect(cfg).toMatch(/b24FormSecret: process\.env\.NUXT_PUBLIC_B24_FORM_SECRET \|\| '3c735r'/)
    expect(cfg).toMatch(/'\/dev-request\/'/)
  })

  it('компонент идёт через ворота согласия сайта и цель Метрики, без внешнего window.BxConsent-подмен', () => {
    const vue = read('docs/app/components/DevRequestForm.vue')
    expect(vue).toMatch(/formGate\(window\.BxConsent/)
    expect(vue).toMatch(/BxConsent\?\.onAnalytics\(load\)/)
    expect(vue).toMatch(/useAnalytics\(\)/)
    expect(vue).toMatch(/track\(FORM_SUBMIT_GOAL\)/)
    expect(vue).not.toMatch(/v-html|innerHTML/)
  })

  it('ждёт баннер согласия, если он загрузился позже компонента (прямой заход на страницу)', () => {
    const vue = read('docs/app/components/DevRequestForm.vue')
    expect(vue).toMatch(/if \(!window\.BxConsent && !framed\)/)
    expect(vue).toMatch(/if \(window\.BxConsent\) \{\s*stopWaiting\(\)\s*applyConsent\(framed\)/)
    expect(vue).toMatch(/BANNER_WAIT_MS/)
    expect(vue).toMatch(/onBeforeUnmount\(\(\) => \{\s*stopWaiting\(\)/)
  })

  it('смена темы не пересобирает загруженную форму', () => {
    const vue = read('docs/app/components/DevRequestForm.vue')
    const srcdocBlock = vue.slice(vue.indexOf('const srcdoc = computed'), vue.indexOf('const failed'))
    expect(srcdocBlock).not.toMatch(/colorMode/)
    expect(vue).toMatch(/theme\.value = colorMode\.value === 'dark'/)
  })

  it('цель Метрики — отдельная и без данных', () => {
    expect(read('docs/shared/devRequestForm.ts')).toMatch(/FORM_SUBMIT_GOAL = 'Dev Request Form Submitted'/)
  })

  it('страница с формой есть и не индексируется', () => {
    const page = read('docs/app/pages/dev-request.vue')
    expect(page).toMatch(/<DevRequestForm/)
    expect(page).toMatch(/robots: 'noindex'/)
  })
})

describe('Play: форма заявки', () => {
  it('отключает хранилища до загрузки формы только в изолированном окне Play', () => {
    const html = buildFormSrcdoc(OK, 'light', { isolated: true })!
    expect(html).toContain('localStorage:{value:undefined}')
    expect(html).toContain('sessionStorage:{value:undefined}')
    expect(html.indexOf('Object.defineProperties')).toBeLessThan(html.indexOf('data-b24-form'))
    expect(buildFormSrcdoc(OK, 'light')).not.toContain('Object.defineProperties')
  })

  it('использует общую проверку согласия и загрузчик формы внутри модального окна', () => {
    const component = read('playgrounds/repl/src/components/PlayDevRequest.vue')
    expect(component).toContain('<B24Modal')
    expect(component).toContain('label="Запрос на разработку"')
    expect(component).toContain('icon="i-bx24-outline-complete-task-list"')
    expect(component).toContain('window.self !== window.top')
    expect(component).toMatch(/formGate\([^)]+\) !== 'load'[\s\S]*?return[\s\S]*?buildFormSrcdoc\(await response.json\(\), theme, \{ isolated: true \}\)/)
    expect(component).toContain('sandbox="allow-scripts allow-forms"')
    expect(component).not.toContain('allow-same-origin')
    expect(component).toContain('referrerpolicy="no-referrer"')
    expect(component).toContain(':srcdoc="srcdoc"')
  })

  it('берёт только публичные поля формы и проверяет их перед выдачей', () => {
    const route = read('docs/server/api/play/form.get.ts')
    expect(route).toContain('useRuntimeConfig(event).public')
    expect(route).toContain('if (!isFormConfigValid(form)) throw')
    expect(route).toContain('return form')
  })
})
