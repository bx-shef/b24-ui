import type { Surface } from '../server/utils/playCatalog'

export interface Pattern {
  id: string
  title: string
  keys: string[]
  components: string[]
  sources: string
  composition: string
  contract: string
  checks: string[]
  code: string
  link: string
}

export function searchAir(patterns: Pattern[], prompt: string, tags: string[] = []) {
  const text = prompt.toLowerCase()
  const hints = new Set(tags.filter(tag => tag.length <= 70).map(tag => tag.toLowerCase()))
  const mentioned = new Set(text.match(/\bb24[a-z0-9]+\b/g))
  return patterns.map((pattern) => {
    const exact = pattern.id === text.trim()
    const byTag = pattern.components.some(tag => hints.has(tag.toLowerCase()))
    const byName = pattern.components.some(tag => mentioned.has(tag.toLowerCase()))
    const words = pattern.keys.filter(key => !key.startsWith('b24') && text.includes(key))
    const focus = pattern.keys.some(key => mentioned.has(key) || hints.has(key))
    const score = exact ? 100 : words.length * 4 + (byName ? 3 : 0) + (byTag ? 1 : 0) + (focus ? 1 : 0)
    return { pattern, score }
  }).filter(item => item.score).sort((a, b) => b.score - a.score).map(item => item.pattern)
}

// A named starter is already reviewed. Don't regenerate it through the edit DSL.
// With custom requirements only use it as an explicitly labelled fallback.
export function namedStarter(patterns: Pattern[], prompt: string, allowDetails = false) {
  const text = prompt.trim().toLowerCase().replace(/[.!]+$/, '').replace(/\s+/g, ' ')
    .replace(/^(?:собери|создай|сделай|покажи|build|create) (?:с нуля )?(?:пример )?(?:air )?/, '')
  const matches = patterns.filter(({ id, title }) => [id, title.toLowerCase()].some(name =>
    text === name || (allowDetails && (text.startsWith(name + ' с ') || text.startsWith(name + ' with ')))))
  return matches.length === 1 ? matches[0] : undefined
}

export function airFacts(tags: string[]) {
  return [
    tags.includes('B24Slideover') && 'B24Slideover имеет side="bottom" по умолчанию. При sheet=true ниже md (48rem) панель становится нижним листом. При sheet=false это переключение отключено. Для правого варианта задавай side="right". #body работает без #content, триггер можно заменить внешним управлением open.',
    tags.includes('B24Icon') && 'У B24Icon для имени bx24 size принимает число или строку, :size="256" допустим, шкалы xs…xl нет. Не путай API с местом в #character. Ширина слота PromoModal на телефоне 10rem, на десктопе 16rem. Предпочитай 80 или 96 для знака. Для адаптивной иконки без size задай class="block mx-auto size-20 md:size-32 text-(--ui-color-accent-main-alert)". text-danger не является токеном Air. Имена проверяй через b24-ui-search-icons.',
    tags.includes('B24Progress') && 'B24Progress без max использует шкалу до 100. modelValue=null означает неопределённый процесс, для отсутствующих данных покажи текст отдельно.'
  ].filter(Boolean).join('\n')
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
