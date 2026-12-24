import { auditFrame } from '../../docs/utils/frameIntent'
import { readFileSync } from 'node:fs'
import { describe, expect, it, vi, afterEach } from 'vitest'
import * as compiler from 'vue/compiler-sfc'
import { checkFrameWindows, panelDraft, readFrame } from '../../docs/server/utils/playFrame'
import { officeDraft, renderScreen, screenFor, checkReview } from '../../docs/server/utils/playWorkflow'
import { renderPlayAnswer } from '../../docs/server/utils/playAssistant'
import { prepareChange } from '../../playgrounds/repl/src/playEditor'
import { reviewDraft } from '../../playgrounds/repl/src/playReview'

const read = (name: string) => readFileSync('docs/server/play/' + name + '.vue.txt', 'utf8')
const screens = { office: read('office'), catalog: read('catalog'), table: read('table') }
const office = { message: 'Промо', title: 'Карта', action: 'Добавить офис', benefits: [['Город', 'Минск'], ['Команда', 'Чекин'], ['Профиль', 'Перейти']] }
const catalog = { message: 'Список', title: 'Мои приложения', placeholder: 'Найти', empty: 'Попросите доступ', apps: ['Календарь', 'Почта'] }

afterEach(() => vi.restoreAllMocks())

describe('Play draft', () => {
  it('compiles independent text feeds without evaluating message data', () => {
    const feed = { type: 'feed', entries: ['Начало', '<img> {{ unsafe() }}'], label: 'Ваш текст', action: 'Добавить' }
    const raw = JSON.stringify({ message: 'Ленты', items: [feed, { ...feed, entries: [] }] })
    const { code } = renderPlayAnswer(raw, false, new Map(), '', [], false, true)
    expect(code).toContain('entries1.push(draft1.trim())')
    expect(code).toContain('entries2.push(draft2.trim())')
    expect(code).toContain(':disabled="!draft1.trim()"')
    expect(code).toContain('&lt;img&gt;')
    const { descriptor, errors } = compiler.parse(code!)
    expect(errors).toEqual([])
    const result = compiler.compileScript(descriptor, { id: 'feed', inlineTemplate: true })
    expect(result.content).not.toContain('_ctx.unsafe')
    expect(() => renderPlayAnswer(JSON.stringify({ message: 'Нет', append: [feed] }))).toThrow()
    for (const extra of [{ entries: Array.from({ length: 21 }, () => 'x') }, { entries: [null] }, { action: ' ' }, { events: {} }]) {
      expect(() => renderPlayAnswer(JSON.stringify({ message: 'Нет', items: [{ ...feed, ...extra }] }))).toThrow()
    }
  })

  it('selects only matching creation scenarios', () => {
    expect(screenFor('Собери промо «Офисы» с картой', screens)).toBe('office')
    expect(screenFor('Собери каталог приложений с поиском у кнопки', screens)).toBe('catalog')
    expect(screenFor('Создай модальное окно удаления офиса', screens)).toBeUndefined()
    expect(screenFor('Собери каталог приложений с поиском и кнопкой удаления на странице', screens)).toBeUndefined()
    expect(screenFor('Собери список офисов', screens)).toBeUndefined()
  })

  it.each([['office', office, 'Добавить офис'], ['catalog', catalog, 'Попросите доступ']] as const)('compiles a customized %s', (key, input, label) => {
    const { code } = renderScreen(key, screens, JSON.stringify(input))
    expect(code).toContain(label)
    expect(code).toContain(input.title)
    const { descriptor, errors } = compiler.parse(code)
    expect(errors).toEqual([])
    expect(compiler.compileScript(descriptor, { id: 'air', inlineTemplate: true }).content).toContain(input.title)
  })

  it('recovers the office promo from validated labels without replacing other screens', () => {
    const labels = ['Создать офис', 'Офисы компании на карте', 'Кто из коллег сейчас на месте', 'Офис в профиле коллеги']
    const read = (text: string[], kind = 'other') => readFrame(JSON.stringify({ kind, regions: text.map(label => ({ role: 'текст', text: label, box: [0, 0, 100, 50] })) })).kind
    expect(read(labels)).toBe('office')
    for (const omitted of labels) expect(read(labels.filter(label => label !== omitted))).toBeUndefined()
    expect(read(labels, 'table')).toBe('table')
    expect(read(labels, 'panel')).toBeUndefined()
    const overlay = readFrame(JSON.stringify({ kind: 'other', regions: [
      { role: 'фон', text: labels.join(' '), box: [0, 0, 400, 900] },
      { role: 'панель', text: 'Контакты', box: [400, 0, 600, 1000] }
    ] }))
    expect(overlay.kind).toBeUndefined()
    expect(overlay.panelWidth).toBe(60)
    expect(read([...labels.slice(1), 'Создать офисы'])).toBeUndefined()
  })

  it('recovers only complete validated office rows with a confirmation', () => {
    const labels = ['Офисы', 'Офисы на карте; Адрес', 'Кто на месте; Коллеги', 'Офис в профиле; Карта', 'Создать офис']
    const draft = officeDraft(screens, ['Офисы', ...labels])
    expect(draft?.confirm).toBe(true)
    expect(draft?.code).toContain('created = true; close()')
    expect(draft?.code).toContain('Офисы на карте')
    expect(officeDraft(screens, ['Закрыть', ...labels.flatMap(row => row.split('; '))])?.code).toBe(draft?.code)
    expect(officeDraft(screens, labels.map(row => row.replace('на месте', 'на\nместе').replace('Адрес', 'Адрес; фото')))?.code).toContain('Адрес; фото')
    expect(officeDraft(screens, labels.slice(1))).toBeUndefined()
    expect(officeDraft(screens, [...labels, 'Дополнительно'])).toBeUndefined()
    expect(officeDraft(screens, labels.map(row => row.replace('Адрес', '<script>')))).toBeUndefined()
    expect(officeDraft(screens, labels.map(row => row.replace('Адрес', '')))).toBeUndefined()
  })

  it('uses local demo data only after an empty catalog captured in the frame', () => {
    const empty = 'Приложений коллег пока нет'
    const render = (evidence?: string[], apps: string[] = [], prompt = '') => renderScreen('catalog', screens, JSON.stringify({ ...catalog, empty, apps }), evidence, prompt)
    const result = render(['Приложений\nколлег', 'пока нет'])
    expect(result.message).toContain('демонстрационные записи')
    expect(result.code).toContain('const populated = ref(false)')
    expect(result.code).toContain('const apps = ["Почта","Календарь"]')
    expect(() => render()).toThrow()
    expect(() => render(['Каталог'], [], empty)).toThrow()
    expect(() => render([empty, 'Собери'], ['<script>'])).toThrow()
  })

  it('recognizes a catalog on top of the portal and validates table cells', () => {
    expect(auditFrame('Проведи UX-аудит и исправь')).toBe(false)
    const regions = [{ role: 'окно', text: 'Вайбкод Создать приложение', box: [10, 20, 300, 500] }]
    expect(readFrame(JSON.stringify({ kind: 'other', regions })).kind).toBe('catalog')
    expect(readFrame(JSON.stringify({ kind: 'table', regions })).kind).toBe('table')
    const partial = readFrame(JSON.stringify({ regions: [...regions, null, { role: 'ошибка', box: [850, 0, 900, 400], text: 'bad' }] }))
    expect(partial.regions).toEqual([{ ...regions[0], appearance: '' }])
    expect(partial.missing).toBe(2)
    checkReview({ message: 'ОК', ops: [] })
    const input = { title: 'Проекты', headers: ['Код', 'Проект'], message: 'Список', placeholder: 'Найти' }
    const table = (rows: string[][]) => renderScreen('table', screens, JSON.stringify({ ...input, rows })).code
    expect(() => table([['1']])).toThrow()
    expect(() => table([['1', '</script>']])).toThrow()
    const code = table([['1', 'Склад'], ['2', '']])
    const proof = ['Проекты Код Проект', '21 Склад', '−25', '1,5']
    expect(() => renderScreen('table', screens, JSON.stringify({ ...input, rows: [['1', 'Пример']] }), proof)).toThrow()
    expect(renderScreen('table', screens, JSON.stringify({ ...input, rows: [['1', 'Склад']] }), proof).code).toContain('Склад')
    expect(() => renderScreen('table', screens, JSON.stringify({ ...input, rows: [['1', 'Склад']] }), [])).toThrow()
    expect(renderScreen('table', screens, JSON.stringify({ ...input, rows: [['1', 'Склад']] }), proof).code).toContain('[["","Склад"]]')
    expect(renderScreen('table', screens, JSON.stringify({ ...input, rows: [['25', 'Склад']] }), proof).code).toContain('[["","Склад"]]')
    expect(code).toContain('Склад')
    expect(code).toContain('>Проекты<')
    expect(compiler.compileScript(compiler.parse(code).descriptor, { id: 'air', inlineTemplate: true }).content).toContain('Проекты')
  })

  it('uses the standalone layout only on an explicit complete table frame', () => {
    const region = { role: 'Таблица', box: [0, 0, 900, 700], text: 'Компании Название Город Север Минск' }
    const frame = (standaloneTable: unknown, regions: unknown[] = [region], kind = 'table') =>
      readFrame(JSON.stringify({ kind, standaloneTable, regions }))
    expect(frame(true, [region, { ...region, role: 'Пагинация' }]).standaloneTable).toBe(false)
    expect(frame(true, [region, { ...region, role: 'панель', box: [998, 0, 2, 900] }]).standaloneTable).toBe(false)
    expect(frame('true').standaloneTable).toBe(false)
    expect(frame(true, [region, null]).standaloneTable).toBe(false)
    expect(frame(true, [region], 'other').standaloneTable).toBe(false)
    expect(frame(true, [region, { ...region, role: 'панель', box: [300, 0, 700, 900] }]).standaloneTable).toBe(false)
    const raw = JSON.stringify({ title: 'Компании', message: 'Список', headers: ['Название', 'Город'], rows: [['Север', 'Минск']], placeholder: 'Поиск', standaloneTable: true })
    expect(renderScreen('table', screens, raw).code).toContain('const standalone = false')
    const code = renderScreen('table', screens, raw, [region.text], '', frame(true).standaloneTable).code
    for (const prompt of ['Добавь пагинацию', 'Нужен выбор строк', 'Чтобы можно было выбирать строки', 'С поиском, пагинацией и выбором строк']) {
      expect(renderScreen('table', screens, raw, [region.text], prompt, true).code).toContain('const standalone = false')
    }
    for (const prompt of ['Без выбора строк и пагинации', 'Без постраничной навигации', 'Не нужна пагинация', 'Do not show pagination']) {
      expect(renderScreen('table', screens, raw, [region.text], prompt, true).code).toContain('const standalone = true')
    }
    expect(code).toContain('const standalone = true')
    expect(code).toContain('const columns = standalone ? fields :')
    expect(code).toContain('<footer v-if="!standalone">')
    expect(code).toContain(':data="standalone ? filtered : visible"')
    expect(compiler.compileScript(compiler.parse(code).descriptor, { id: 'list', inlineTemplate: true }).content).toContain('Компании')
  })

  it('keeps only usable regions and rejects a field used as a dialog trigger', () => {
    const good = { role: 'окно', box: [0, 0, 1000, 1000] }
    const raw = JSON.stringify({ regions: [good, { ...good, text: ['bad'] }] })
    expect(readFrame('```json\n' + raw + '\n```').missing).toBe(1)
    const body = [{ type: 'text', label: 'Тело' }]
    const button = { type: 'button', label: 'Показать' }
    for (const bad of [{ component: 'B24Input' }, { ...button, component: 'B24Input' }, { component: 'B24Button', props: { label: 'Показать', disabled: true } }]) {
      expect(() => checkFrameWindows([{ component: 'B24Modal', items: [bad], slots: { body } }])).toThrow()
    }
    expect(() => checkFrameWindows([{ component: 'B24Modal', items: [button], slots: { body, default: [button] } }])).toThrow()
    expect(() => checkFrameWindows([{ type: 'card', items: [{ component: 'B24Slideover' }] }])).toThrow()
    checkFrameWindows([{ component: 'B24Modal', items: [{ type: 'button', label: 'Показать' }], slots: { body: [{ type: 'text', label: 'Тело' }] } }])
  })

  it('requires explicit local closure on short confirmation buttons in a frame', () => {
    const render = (close: unknown, frame = true) => renderPlayAnswer(JSON.stringify({
      message: 'Пульсация',
      items: [{ type: 'modal', title: 'Удалить сделку?', label: 'Открыть', items: [
        { type: 'text', label: 'Сделка Маяк' },
        { type: 'row', items: [
          { type: 'button', label: 'Удалить', pulse: true, close },
          { type: 'button', label: 'Отмена', close: true }
        ] }
      ] }]
    }), false, undefined, '', [], frame, true).code!
    for (const invalid of [undefined, false, 'true']) expect(() => render(invalid)).toThrow('close:true')
    expect(render(true).match(/@click="open1 = false"/g)).toHaveLength(2)
    expect(render(false, false)).toContain('motion-safe:animate-pulse')
  })

  it('distinguishes a generic card from a popover trigger inside a screenshot window', () => {
    const render = (component: string) => renderPlayAnswer(JSON.stringify({
      message: 'Пульсация',
      items: [{ type: 'modal', label: 'Открыть', items: [
        { component, items: [{ type: 'button', label: 'Выбор', pulse: true }] }
      ] }]
    }), false, new Map([[component, { props: [], emits: [], slots: [{ name: 'default' }] }]]), '', [], true, true).code!
    expect(() => render('B24Card')).toThrow('close:true')
    expect(render('B24Popover')).toContain('label="Выбор"')
  })

  it('compiles a panel with a trigger, selected rows and closing actions', () => {
    const panel = { type: 'panel', label: 'Открыть', title: 'Список клиентов', width: 55,
      items: [{ type: 'switch', label: 'Автообновление', checked: true }, { type: 'checkbox', label: 'В работе', checked: true }],
      actions: [{ label: 'Сохранить' }, { label: 'Отмена', color: 'secondary' }] }
    const render = (fields = {}) => renderPlayAnswer(JSON.stringify({ message: 'Панель', items: [{ ...panel, ...fields }] })).code!
    const raw = JSON.stringify({ message: 'Окна', items: [{ type: 'modal', label: 'Открыть', items: [{ type: 'text', label: 'Текст' }] }, panel] })
    expect(renderPlayAnswer(raw).code).not.toContain('ref(true)')
    const preview = renderPlayAnswer(raw, false, undefined, '', [], true).code
    expect(preview).toContain('open1 = ref(true)')
    expect(preview).toContain('open2 = ref(false)')
    const nested = JSON.stringify({ message: 'Вложенное окно', items: [{ type: 'card', items: [JSON.parse(raw).items[0]] }, panel] })
    expect(renderPlayAnswer(nested, false, undefined, '', [], true).code).toContain('open2 = ref(true)')
    const code = render()
    expect(code).toContain('<B24Slideover')
    expect(code).toContain('#footer')
    expect(code.match(/@click="open1 = false"/g)).toHaveLength(2)
    expect(code.match(/:default-value="true"/g)).toHaveLength(2)
    expect(compiler.compileScript(compiler.parse(code).descriptor, { id: 'air', inlineTemplate: true }).content).toContain('Список клиентов')
    expect(render({ actions: [] })).not.toContain('#footer')
    expect(() => panelDraft(JSON.stringify({ ...panel, items: [{ component: 'B24Modal' }] }), 55)).toThrow()
    expect(render({ width: 'bad', actions: [{ label: '" @click="bad' }] })).not.toContain('@click="bad')
  })

  it('keeps data out of markup, JS and executable operations', () => {
    const render = (updates: object) => renderScreen('office', screens, JSON.stringify({ ...office, ...updates }))
    expect(render({ title: '" @click="bad' }).code).toContain('title="&quot; @click=&quot;bad"')
    expect(() => render({ benefits: [['</script>', 'a'], ...office.benefits.slice(1)] })).toThrow()
    expect(() => render({ title: '{{ bad() }}' })).toThrow()
    expect(() => checkReview({ items: [] })).toThrow()
    expect(() => checkReview({ ops: [{ op: 'remove' }] })).toThrow()
    expect(() => checkReview({ ops: [{ op: 'set', index: 0, props: { label: 'a' }, events: {} }] })).toThrow()
  })

  it('repairs the compiled draft and rechecks without looping or touching another action', async () => {
    const code = '<template><B24Button label="Открыть"/><B24Button icon="i-bx24-outline-cross-m" /></template>'
    const patch = { message: 'Нет имени', ops: [{ op: 'set', component: 'B24Button', index: 1, props: { 'aria-label': 'Закрыть' } }] }
    checkReview(patch)
    const reply = renderPlayAnswer(JSON.stringify(patch), false, new Map([['B24Button', { props: [], emits: [], slots: [] }]]), code)
    const request = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json(reply))
    const result = await reviewDraft(code, 'Собери', new AbortController().signal, () => true, async (draft, change) => prepareChange(compiler, draft, change))
    expect(request).toHaveBeenCalledTimes(2)
    expect(result.code).toContain('aria-label="Закрыть"')
    expect(result.code).toContain('<B24Button label="Открыть"/>')
    expect(JSON.parse(String(request.mock.calls[1]![1]!.body))).toMatchObject({ code: result.code, verify: true })
    expect(result.notes.join(' ')).toContain('Лимит')
    expect(() => prepareChange(compiler, result.code, reply)).toThrow()
    expect(() => prepareChange(compiler, code, reply, undefined, code)).toThrow('вне области')
    const bound = code.replace('icon=', ':aria-label="name" icon=')
    expect(() => prepareChange(compiler, bound, reply, undefined, '')).toThrow('существующие')
    expect(() => prepareChange(compiler, result.code, reply, undefined, '')).toThrow('существующие')
    expect(prepareChange(compiler, code, reply, undefined, '<template/>')).toBe(result.code)
  })

  it('discards corrections after a manual edit or cancellation', async () => {
    const prepare = vi.fn()
    for (const stop of [true, false]) {
      const controller = new AbortController()
      let current = true
      vi.spyOn(globalThis, 'fetch').mockImplementationOnce(async () => {
        if (stop) controller.abort()
        else current = false
        return Response.json({ message: 'OK', ops: [{ op: 'set' }] })
      })
      await reviewDraft('before', 'Проверь', controller.signal, () => current, prepare)
    }
    expect(prepare).not.toHaveBeenCalled()
  })
})

it('rejects inert completion and replacement of a due date even if the summary says nothing', () => {
  const button = { type: 'button', label: 'Завершить' }
  const generate = (item: unknown, prompt: string, frame = false, status = '') => renderPlayAnswer(
    JSON.stringify({ message: 'Карточка', state: { status }, items: [item] }), false, new Map(), '', [], frame, true, prompt
  )
  expect(() => generate(button, 'При нажатии покажи статус')).toThrow('нет обработчика')
  expect(() => generate(button, '', true)).toThrow('нет обработчика')
  expect(() => generate({ ...button, props: { disabled: true, label: 'Нет' } }, 'Статичный заголовок, при нажатии покажи статус')).toThrow('нет обработчика')
  expect(() => generate({ component: 'B24Button', props: { label: 'Завершить', type: 'submit' } }, '', true)).toThrow('нет обработчика')
  expect(() => generate({ type: 'button', label: 'Сохранить' }, 'Покажи сохранённое имя')).toThrow('нет обработчика')
  expect(() => generate({ type: 'button', label: 'Продолжить' }, 'По клику на «Продолжить» открой окно')).toThrow('нет обработчика')
  for (const date of ['Сегодня', 'Завтра в 14:00', '21.06.2026']) {
    const action = { component: 'B24Button', props: { label: 'Завершить' }, events: { click: { state: 'status', value: 'Готово' } } }
    expect(() => generate(action, '', true, date)).toThrow('дату вместо статуса')
  }
  expect(renderPlayAnswer(JSON.stringify({ message: 'Макет', items: [button] }), false, new Map(), '', [], false, true, 'Статичный макет без действий').code).toContain('Завершить')
})
