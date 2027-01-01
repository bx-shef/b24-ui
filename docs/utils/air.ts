import type { Surface } from '../server/utils/playCatalog'

export interface Pattern {
  id: string
  title: string
  tasks: { task: string, plan: string, verify: string }[]
  keys: string[]
  components: string[]
  sources: string
  composition: string
  contract: string
  checks: string[]
  code: string
  link: string
}

// Match stems only at word boundaries. Combinations describe user intent,
// not individual project names. Keep direct docs-chat scoring unchanged.
function intentScores(text: string): Record<string, number> {
  const tokens: string[] = text.match(/[\p{L}\p{N}]+/gu) || []
  const has = (...stems: string[]) => tokens.some(token => stems.some(stem => token.startsWith(stem)))
  const collection = has('список', 'списк', 'реестр', 'таблиц', 'управлен', 'массов', 'отбор', 'группов')
    && has('сделк', 'сделок', 'заказ', 'заявк', 'заявок', 'поставщик', 'контакт', 'клиент', 'компаний', 'компаниями')
  const companyRegister = has('компаний', 'компаниями') && has('реестр', 'список', 'управлен', 'массов', 'группов') && !has('карточ', 'реквизит', 'прав', 'рол', 'доступ')
  const integration = has('интеграц', 'синхрониз') && has('настро', 'параметр')
  const edit = has('редакт', 'измен', 'правк', 'поправ', 'переимен', 'исправ', 'обнов', 'помен', 'менят', 'откат', 'отмен', 'сохран', 'чернов', 'edit', 'inline')
  const object = has('карточ', 'запис', 'регламент', 'объект', 'профил', 'паспор', 'сущност', 'спецификац', 'анкет', 'смет', 'record')
  const rows = has('пункт', 'строк', 'вложен', 'дочерн', 'позици', 'подзадач', 'подпункт', 'состав', 'элемент')
  const local = has('месте', 'уход', 'переход', 'перезагруз', 'inline', 'режим', 'переключ', 'чтен', 'просмотр')
  const flow = has('пошаг', 'многошаг', 'этап', 'wizard', 'stepper', 'многоэтап', 'поэтап', 'последоват') || tokens.some(token => /^шаг(?:[ауеи]|ов|ом|ам|ами|ах)?$/.test(token)) || tokens.some((token, i) => /^мастер(?:[аеу]|ом)?$/.test(token) && tokens[i + 1] !== 'по')
  const back = has('назад', 'предыдущ', 'вернут', 'возврат', 'далее', 'вперед', 'продолж')
  const summary = has('сводк', 'итог', 'проверк', 'сверк', 'подтвержд')
  const finish = has('запуск', 'отправ', 'создан', 'оформ', 'заверш', 'подпис', 'публикац', 'старт')
  const file = has('документ', 'файл', 'pdf', 'пдф', 'договор', 'накладн', 'отчет', 'бланк', 'акта', 'актом', 'протокол', 'скан', 'вложени', 'viewer') || tokens.some(token => /^(?:акт|счет(?:[ауеы]|ом|ов)?)$/.test(token))
  const preview = has('предпросмотр', 'просмотр', 'превью', 'макет', 'читать', 'чтен', 'preview')
  const note = has('коммент', 'заметк', 'пометк', 'замечан', 'примечан', 'реквизит', 'параметр', 'настро', 'аннотац')
  const panel = has('панел', 'боков', 'слайдер', 'slideover', 'sidepanel', 'справа', 'рядом', 'колон', 'двухколон', 'прокрутк')
  const remove = has('удалени', 'удалить', 'уничтож', 'необратим')
  return {
    confirmation: remove ? 46 : 0,
    record: ((object && (edit || rows || local)) || ((rows || local) && edit) ? 24 : object ? 6 : 0),
    wizard: flow ? 36 : ((back && (summary || finish || has('форм', 'ввод'))) || (summary && finish)) ? 22 : 0,
    viewer: (file && (preview || panel || note)) || (preview && (note || panel)) ? 32 : file ? 6 : 0,
    sidepanel: integration ? 10 : panel ? 5 : 0,
    call: has('звонк', 'разговор', 'расшифров', 'таймкод') ? 34 : 0,
    scenarios: has('расписан', 'периодич', 'регуляр', 'ежеднев') ? 30 : 0,
    company: !companyRegister && has('компани') && (edit || has('инн', 'реквизит', 'форм')) ? 28 : 0,
    directory: has('таблиц', 'список', 'списке') && has('фильтр', 'компани', 'поиск') ? 26 : collection && !has('прав', 'рол', 'доступ') ? 10 : 0
  }
}

export function searchAir(patterns: Pattern[], prompt: string, tags: string[] = [], includeTasks = true) {
  const text = includeTasks ? prompt.toLowerCase().normalize('NFKC').replaceAll('ё', 'е').replace(/\s+/g, ' ') : prompt.toLowerCase()
  const intents = includeTasks ? intentScores(text) : undefined
  const hints = new Set(tags.filter(tag => tag.length <= 70).map(tag => tag.toLowerCase()))
  const mentioned = new Set(text.match(/\bb24[a-z0-9]+\b/g))
  return patterns.map((pattern) => {
    const exact = pattern.id === text.trim()
    const byTag = pattern.components.some(tag => hints.has(tag.toLowerCase()))
    const byName = pattern.components.some(tag => mentioned.has(tag.toLowerCase()))
    const words = pattern.keys.filter(key => !key.startsWith('b24') && !(includeTasks && key === 'мастер') && text.includes(key))
    const focus = pattern.keys.some(key => mentioned.has(key) || hints.has(key))
    const taskMatch = includeTasks && pattern.tasks.some(({ task }) => text.includes(task.toLowerCase()))
    const direct = taskMatch && pattern.tasks.some(({ task }) => text.trim() === task.toLowerCase())
    const intent = intents && Object.hasOwn(intents, pattern.id) ? intents[pattern.id]! : 0
    const base = words.length * 4 + (byName ? 3 : 0) + (byTag ? 1 : 0) + (focus ? 1 : 0)
    const score = exact ? 1000 : direct ? 500 : intent + (taskMatch ? 12 : 0) + base
    return { pattern, score }
  }).filter(item => item.score).sort((a, b) => b.score - a.score).map(item => item.pattern)
}

export function airFacts(tags: string[]) {
  return [
    tags.includes('B24Slideover') && 'B24Slideover имеет side="bottom" по умолчанию. При sheet=true ниже md (48rem) панель становится нижним листом. При sheet=false это переключение отключено. Для правого варианта задавай side="right". #body работает без #content, триггер можно заменить внешним управлением open.',
    tags.includes('B24Icon') && 'У B24Icon для имени bx24 size принимает число или строку, :size="256" допустим, шкалы xs…xl нет. Не путай API с местом в #character. Ширина слота PromoModal на телефоне 10rem, на десктопе 16rem. Предпочитай 80 или 96 для знака. Для адаптивной иконки без size задай class="block mx-auto size-20 md:size-32 text-(--ui-color-accent-main-alert)". text-danger не является токеном Air. Имена проверяй через b24-ui-search-icons.',
    tags.includes('B24Progress') && 'B24Progress без max использует шкалу до 100. modelValue=null означает неопределённый процесс, для отсутствующих данных покажи текст отдельно.'
  ].filter(Boolean).join('\n')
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
