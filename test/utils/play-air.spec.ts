import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { compileScript, parse } from 'vue/compiler-sfc'
import { buildAir, parseAir } from '../../docs/utils/buildAir'
import { searchAir, validateUsage } from '../../docs/utils/air'

const { patterns } = buildAir('skills/b24-ui-air/references')

describe('Air in MCP and Play', () => {
  it('keeps business hints external and checks recoverable actions', () => {
    const query = 'управление сделками отдела продаж'
    expect(searchAir(patterns, query, [], false)).toEqual([])
    expect(searchAir(patterns, 'списание по сделке')).toEqual([])
    const plans = searchAir(patterns, query)[0]!.tasks.map(item => item.plan).join(' ')
    expect(plans).toContain('B24FilterPanel')
    expect(plans).toContain('B24FilterField')
    expect(searchAir(patterns, query)[0]!.tasks.some(item => item.verify.includes('охват выбора'))).toBe(true)
    expect(searchAir(patterns, 'Настройки интеграции')[0]!.tasks.some(item => item.verify.includes('восстановление'))).toBe(true)
    expect(searchAir(patterns, 'Настройки интеграции')[0]!.tasks.some(item => item.plan.includes('без записи'))).toBe(true)
  })

  it.each([
    ['редактирование на месте', 'record'], ['пошаговая форма', 'wizard'],
    ['мастер запуска', 'wizard'], ['панель документа', 'viewer'],
    ['карточка компании', 'directory'], ['редактирование компании', 'company'],
    ['список с фильтрами', 'directory'], ['закрепить действия', 'sidepanel'],
    ['подтверждение удаления', 'confirmation'], ['настройки', 'sidepanel'],
    ['пустое состояние', 'directory'], ['повторить после ошибки', 'directory'],
    ['подключение интеграции', 'roles'], ['выбор пользователей', 'roles']
  ])('grounds %s in a specific task, plan and verification step', (query, id) => {
    const pattern = searchAir(patterns, query!)[0]
    expect(pattern?.id).toBe(id)
    expect(pattern?.tasks.find(item => item.task.toLowerCase() === query)?.verify).toBeTruthy()
  })

  it.each([
    ['Управление сделками отдела продаж', 'directory'],
    ['Поиск сделок, групповые действия, создание и изменение сделки', 'directory'],
    ['Реестр компаний', 'directory'],
    ['Реестр компаний с групповым изменением статуса', 'directory'],
    ['Управление компаниями, создавать новые и изменять существующие', 'directory'],
    ['Реестр заказов', 'directory'],
    ['Редактировать карточку сделки со списком контактов', 'record'],
    ['Изменить список позиций заказа на месте', 'record'],
    ['Управление правами доступа к сделкам', 'roles'],
    ['Настроить подключение интеграции с проверкой прав', 'roles'],
    ['Параметры синхронизации заказов', 'sidepanel'],
    ['Список сделок', 'directory'], ['Реестр заявок', 'directory'],
    ['Подключение интеграции с CRM', 'roles'],
    ['Изменить карточку клиента и добавить несколько строк', 'record'],
    ['Редактировать карточку сделки с несколькими контактами', 'record'],
    ['Настройки интеграции приложения', 'sidepanel'],
    ['Показать PDF и ввести замечание', 'viewer'],
    ['Создать проект по шагам', 'wizard'],
    ['Изменить вложенные строки', 'record'],
    ['Подтверждение удаления файла', 'confirmation'],
    ['Настройки просмотра документа', 'viewer'],
    ['Форма компании', 'company']
  ])('ranks intent in %s', (query, expected) => {
    expect(searchAir(patterns, query!)[0]?.id).toBe(expected)
  })

  it('does not guess for unrelated text or activate intent in chat', () => {
    for (const q of ['шагомер', 'счётчик', 'фломастер', 'мастерская', 'мастер по ремонту']) expect(searchAir(patterns, q)).toEqual([])
    expect(searchAir(patterns, 'геология')).toEqual([])
    expect(searchAir(patterns, 'PDF', [], false)).toEqual([])
    expect(searchAir(patterns, 'PDF')[0]?.id).toBe('viewer')
  })

  it('keeps the direct chat lookup independent of external task ranking', () => {
    expect(searchAir(patterns, 'карточка компании', [], false)[0]?.id).toBe('company')
  })

  it('keeps the destructive confirmation consistent with the docs', () => {
    expect(patterns.find(item => item.id === 'confirmation')?.code).toBe(
      readFileSync('docs/app/components/content/examples/modal/ModalIllustratedExample.vue', 'utf8').trim()
    )
  })

  it('selects relevant patterns without copying user instructions', () => {
    expect(patterns.length).toBeGreaterThanOrEqual(10)
    expect(searchAir(patterns, 'разбери', ['B24Slideover'])[0]?.id).toBe('sidepanel')
    expect(searchAir(patterns, 'расписание заданий')[0]?.id).toBe('scenarios')
  })

  it('indexes component names and rejects malformed or non-local sources', () => {
    expect(searchAir(patterns, 'B24Card').map(item => item.id)).toContain('sidepanel')
    const source = readFileSync('skills/b24-ui-air/references/patterns/sidepanel.md', 'utf8').trim()
    expect(() => parseAir('test', source.replace('## Композиция', '## Поведение'))).toThrow()
    expect(() => parseAir('test', source.replace('const open', 'fetch(url)\nconst open'))).toThrow()
    expect(() => parseAir('test', source.replace('LIVE', 'x'.repeat(1501)))).toThrow()
  })

  it.each(patterns)('compiles $id from the same source as its share link', (pattern) => {
    const { code, link, id, checks } = pattern
    const bytes = Buffer.from(link.split('#')[1]!, 'base64')
    expect(bytes.readUInt16BE(0)).toBe(0x78DA)
    expect(new Set(checks).size).toBe(10)
    expect(checks.every(line => line.includes(' → '))).toBe(true)
    expect(searchAir(patterns, id)[0]?.id).toBe(id)
    expect(JSON.parse(inflateSync(bytes).toString())).toEqual({ 'App.vue': code })
    const { descriptor, errors } = parse(code)
    expect(errors).toEqual([])
    expect(compileScript(descriptor, { id, inlineTemplate: true }).content).toContain('setup')
    expect(code).not.toMatch(/\b(?:fetch|XMLHttpRequest|getUserMedia|useSpeechRecognition|WebSocket)\b/)
  })

  it('requires both halves of a model and reports unconfirmed names', () => {
    const surface = { props: [{ name: 'open' }, { name: 'title' }], emits: [{ name: 'update:open' }], slots: [{ name: 'footer' }] }
    expect(validateUsage(surface, { props: ['open', 'bad'], events: ['primary'], slots: ['footer'], models: ['open', 'title'] }).unconfirmed)
      .toEqual({ props: ['bad'], events: ['primary'], slots: [], models: ['title'] })
  })
})
