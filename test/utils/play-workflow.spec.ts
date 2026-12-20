import { readFileSync } from 'node:fs'
import { describe, expect, it, vi, afterEach } from 'vitest'
import * as compiler from 'vue/compiler-sfc'
import { renderScreen, screenFor, checkReview } from '../../docs/server/utils/playWorkflow'
import { renderPlayAnswer } from '../../docs/server/utils/playAssistant'
import { prepareChange } from '../../playgrounds/repl/src/playEditor'
import { reviewDraft } from '../../playgrounds/repl/src/playReview'

const read = (name: string) => readFileSync('docs/server/play/' + name + '.vue.txt', 'utf8')
const screens = { office: read('office'), catalog: read('catalog') }
const office = { message: 'Промо', title: 'Карта', action: 'Добавить офис', benefits: [['Город', 'Минск'], ['Команда', 'Чекин'], ['Профиль', 'Перейти']] }
const catalog = { message: 'Список', title: 'Мои приложения', placeholder: 'Найти', empty: 'Попросите доступ', apps: ['Календарь', 'Почта'] }

afterEach(() => vi.restoreAllMocks())

describe('Play draft', () => {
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
