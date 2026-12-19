import type { Surface } from '../server/utils/playCatalog'

export interface Pattern {
  id: string
  title: string
  keys: string[]
  sources: string
  composition: string
  contract: string
  checks: string[]
  code: string
  link: string
}

export function searchAir(patterns: Pattern[], prompt: string, tags: string[] = []) {
  const text = prompt.toLowerCase()
  return patterns.map((pattern) => {
    const score = pattern.keys.reduce((n, key) => n + (text.includes(key) ? 3 : tags.some(tag => tag.toLowerCase() === key) ? 1 : 0), 0)
    return { pattern, score }
  }).filter(item => item.score).sort((a, b) => b.score - a.score).map(item => item.pattern)
}

export function airInstructions(patterns: Pattern[], create: boolean) {
  if (!patterns.length) return ''
  return [
    'Air. Отделяй API библиотеки от композиции, логики приложения и пробелов. Сначала ответь по текущему коду. Назови переход состояния, узкий экран и клавиатуру, когда это относится к вопросу. LIVE и SCREEN описывают портал, не API. Не переноси его размеры буквально.',
    ...patterns.map(p => [p.id, p.composition, p.contract].join(' ')),
    create ? 'Для нового демонстрационного примера по подходящему паттерну предпочти готовый вариант {"message":"Предлагаю локальный пример","recipe":"id"} с указанным выше id вместо items. Только эти два поля. Не применяй для правок.' : ''
  ].join('\n')
}

type Usage = Partial<Record<'props' | 'events' | 'slots' | 'models', string[]>>

export function validateUsage(surface: Surface, usage: Usage) {
  const has = (entries: Surface['props'], name: string) => entries.some(entry => entry.name === name)
  const props = (usage.props ?? []).filter(name => !has(surface.props, name))
  const events = (usage.events ?? []).filter(name => !has(surface.emits, name))
  const slots = (usage.slots ?? []).filter(name => !has(surface.slots, name))
  const models = (usage.models ?? []).filter(name => !has(surface.props, name) || !has(surface.emits, 'update:' + name))
  return { unconfirmed: { props, events, slots, models }, scope: 'Только имена в публичном API. Значения, типы и проброс DOM-атрибутов проверяйте отдельно.' }
}
