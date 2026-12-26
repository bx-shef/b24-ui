import { icons } from '@bxshefby/icons-json'

type Member = { name: string, type?: string, required?: boolean }
export type Surface = { props: Member[], slots: Member[], emits: Member[] }
type Target = { component: string, index?: number, target?: string }
export type Operation = Target & { op: 'promoActions' | 'convert' | 'adapt' | 'set' | 'remove' | 'move' | 'insert' | 'slot', to?: Target, attributes?: Record<string, string>, content?: string, slot?: string, checkItem?: boolean }

// The only identifiers interpolated into Vue expressions are generated here.
function key(value: unknown): string {
  if (typeof value !== 'string' || !/^[a-z]\w{0,48}$/i.test(value)
    || /^(?:constructor|prototype|toString|valueOf|hasOwnProperty|__.*)$/i.test(value)) throw new Error('Недопустимое имя поля')
  return value
}

function entries(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Ожидается объект')
  return Object.entries(value)
}

function escape(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

// Nested items may themselves be forwarded to primitives, links, icons or DOM nodes.
function safeField(name: string) {
  key(name)
  if (/html$/i.test(name) || /^(?:on|template$|light$|dark$|formaction|src|href|innerhtml|outerhtml|xmlns|xlink|ref$|is$|as$|to$|style$|action$|form$|url$|target$|component$|render$|html$|image$|poster$|dataurl$|editor$|extensions$|editorProps$|contenteditable$|dangerously|teleport$)/i.test(name)) throw new Error('Только локальные данные')
}

function localIcon(value: unknown) {
  return typeof value === 'string' && /^(?:i-bx24-|bx24:)/.test(value) && Object.hasOwn(icons.icons, value.replace(/^(?:i-bx24-|bx24:)/, ''))
}

function checkData(value: unknown, depth = 0, name = '') {
  if (depth > 8) throw new Error('Слишком глубокая структура данных')
  if (Array.isArray(value)) {
    for (const item of value) checkData(item, depth + 1, name)
  } else if (value && typeof value === 'object') {
    for (const [field, child] of entries(value)) {
      safeField(field)
      checkData(child, depth + 1, field)
    }
  } else if (typeof value === 'string') {
    if (value.length > 1000 || /[<>]|(?:https?|javascript|data|file|blob):|\/\/|url\s*\(/i.test(value)) throw new Error('Нужен обычный текст без HTML и адресов')
    if (/icon$/i.test(name) && !localIcon(value)) throw new Error('Нужна локальная иконка bx24')
  } else if (value !== null && typeof value !== 'boolean' && !Number.isFinite(value)) throw new Error('Некорректное значение')
}

function literal(value: unknown) {
  checkData(value)
  return JSON.stringify(value).replaceAll('<', '\\u003c')
}

function checkType(type: string | undefined, value: unknown) {
  const options = type?.split(' | ').filter(option => option !== 'undefined')
  if (!options?.length || !options.every(option => /^(?:"[^"]*"|'[^']*'|number|string|boolean|null|true|false)$/.test(option))) return
  if (!options.some(option => option === typeof value || option === JSON.stringify(value) || (typeof value === 'string' && option === `'${value}'`))) throw new Error('Значение должно соответствовать ' + type?.slice(0, 240))
}

function textStatus(node: any) {
  return node?.component === 'B24Badge' && typeof node.bind?.label === 'string'
    && !node.items?.length && !Object.keys(node.slots ?? {}).length
    && Object.keys(node.bind).length === 1 && !node.models && !node.events
    && Object.keys(node.props ?? {}).every(name => ['color', 'size', 'variant', 'class'].includes(name))
}

export function checkFeedback(items: unknown, state: unknown, result: string) {
  const fields = new Map(entries(state ?? {}))
  const statuses: string[] = []
  const buttons: any[] = []
  let cards = 0
  function visit(nodes: unknown, depth = 0, visible = true) {
    if (!Array.isArray(nodes) || depth > 8) return
    for (const node of nodes) {
      if (/(?:^|[\s:!])(?:hidden|invisible|sr-only|opacity-0|pointer-events-none)!?(?:$|\s)/.test(node?.props?.class ?? '')) {
        throw new Error('Оставь кнопку и результат видимыми')
      }
      if (visible && textStatus(node) && fields.get(node.bind.label) === '') statuses.push(node.bind.label)
      if (node?.component === 'B24Button' || node?.type === 'button') buttons.push(visible ? node : {})
      const card = node?.component === 'B24Card' || (!node?.component && node?.type === 'card')
      if (node?.props?.b24ui || node?.bind?.b24ui) throw new Error('Для статуса и карточки используй штатное оформление без b24ui')
      if (card && ++cards > 1) throw new Error('Оставь одну карточку без вложенных карточек')
      const layout = !node?.component && ['row', 'column', 'grid'].includes(node?.type)
      visit(node?.items, depth + 1, visible && (card || layout))
      for (const [slot, children] of Object.entries(node?.slots ?? {})) {
        visit(children, depth + 1, visible && node?.component === 'B24Card' && ['default', 'header', 'footer'].includes(slot))
      }
    }
  }
  visit(items)
  const button = buttons[0]
  const click = button?.events?.click
  const action = Array.isArray(click) && click.length === 1 ? click[0] : click
  if (cards !== 1 || buttons.length !== 1 || button.component !== 'B24Button' || button.props?.disabled || button.props?.loading
    || button.bind?.disabled || button.bind?.loading || button.disabledWhenEmpty || statuses.length !== 1 || statuses[0] !== action?.state
    || action.value !== result || Object.keys(action).some(key => !['state', 'value'].includes(key))) {
    throw new Error('Нужна одна карточка с активной B24Button с events.click {state, value} и точным текстом результата. Привяжи B24Badge без содержимого через bind.label к той же изначально пустой строке.')
  }
  return statuses[0]
}

export function playCatalog(api: Map<string, Surface>, state: unknown = {}, current = '', feedbackState?: string) {
  const fields = new Map(entries(state))
  const declarations: string[] = []
  const ref = (name: unknown) => 'play_' + key(name)
  for (const [name, value] of fields) {
    if (new RegExp('\\b' + ref(name) + '\\b').test(current)) throw new Error('Переменная уже есть. Используй её без повторного объявления.')
    if (fields.size > 32) throw new Error('Слишком много переменных')
    declarations.push(`const ${ref(name)} = playRef(${literal(value)})`)
  }
  const variable = (name: unknown) => {
    const id = ref(name)
    if (!fields.has(String(name)) && !current.includes('const ' + id + ' = playRef(')) throw new Error('Нет локальной переменной ' + id)
    return id
  }
  const written = new Set<string>()
  const displayed = new Set<string>()
  function read(name: unknown) {
    const id = variable(name)
    displayed.add(id)
    return id
  }
  function checkEffects(items: unknown) {
    // An event in a closed window is reachable only after its opener.
    // Revisit the bounded tree until no new window can become reachable.
    const opened = new Set<string>()
    const closed = new Set<string>()
    function visit(nodes: unknown, depth = 1) {
      if (!Array.isArray(nodes) || depth > 8) return
      for (const node of nodes) {
        if (!node || node.props?.disabled || node.props?.loading) continue
        const window = ['B24Modal', 'B24Slideover'].includes(node.component)
        if (window && node.props?.open === false) {
          visit(node.items ?? node.slots?.default, depth + 1)
          continue
        }
        const id = window && (node.models?.open ?? node.bind?.open)
        if (id && fields.get(id) === false && !opened.has(id)) {
          const triggers = node.items ?? node.slots?.default
          const first = triggers?.[0]
          // DialogTrigger delegates to its child. A wrapper can contain a focusable control.
          if (node.models?.open && triggers?.length === 1 && first && first.type !== 'text'
            && !first.props?.disabled && !first.props?.loading) opened.add(id)
          else closed.add(id)
          visit(triggers, depth + 1)
          continue
        }
        for (const value of Object.values(node.events ?? {})) {
          for (const action of Array.isArray(value) ? value : [value]) {
            if (action?.toggle === true || action?.value === true) opened.add(action.state)
          }
        }
        if (!window) {
          for (const model of Object.values(node.models ?? {})) {
            if (typeof model === 'string') opened.add(model)
          }
        }
        visit(node.items, depth + 1)
        for (const children of Object.values(node.slots ?? {})) visit(children, depth + 1)
      }
    }
    let before: number
    do {
      before = opened.size
      visit(items)
    } while (opened.size > before)
    for (const id of closed) {
      if (!opened.has(id)) throw new Error('Закрытое окно без кнопки открытия. Перенеси B24Button в items окна либо используй type panel с actions или type modal с кнопкой close:true.')
    }
    if (fields.size && !displayed.size && !written.size) throw new Error('Объявлены данные, но ни один элемент не связан с ними. Проверь вложенность items, поля, models и действия кнопок.')
    for (const id of written) {
      if (!displayed.has(id)) throw new Error('Действие меняет ' + id + ', но экран не использует результат. Добавь bind или models на видимом компоненте. Для текстовой метки B24Badge используй bind.label вместо props.label.')
    }
  }
  const surface = (name: string) => {
    const meta = api.get(name)
    if (!meta || !/^(?:B24|Prose)[A-Z]\w*$/.test(name)) throw new Error('Нет компонента в каталоге Play')
    return meta
  }
  function attributes(node: any, creating: boolean) {
    const meta = surface(node.component)
    const attrs = new Map<string, string>()
    if (node.component === 'B24Calendar' && [node.props, node.bind, node.models].some(obj => obj?.placeholder !== undefined)) throw new Error('Для Calendar.placeholder нужен DateValue, обычный JSON не подходит')
    if (node.component === 'ProsePrompt' && [node.props, node.bind, node.models].some(obj => obj?.actions !== undefined)) throw new Error('Доступно только копирование')
    if (node.component === 'B24Editor') {
      // Markdown and rich content can load resources even without an explicit URL.
      const allowed = ['placeholder', 'editable', 'autofocus', 'class']
      for (const field of [...Object.keys(node.props ?? {}), ...Object.keys(node.bind ?? {}), ...Object.keys(node.models ?? {})]) {
        if (!allowed.includes(field)) throw new Error('Редактор доступен только для локального ввода текста')
      }
      if (creating) attrs.set('image', ':image="false"')
    }
    for (const [name, value] of entries(node.props ?? {})) {
      if (name === 'aria-live' && node.component === 'B24Badge' && node.op === 'set' && !creating) {
        if (value !== 'polite') throw new Error('Для объявления статуса доступно только aria-live="polite".')
        attrs.set(name, 'aria-live="polite"')
        continue
      }
      if (name === 'aria-label' && ['B24Button', 'B24Input', 'B24Textarea'].includes(node.component)) {
        if (typeof value !== 'string' || !value.trim()) throw new Error('Нужно доступное имя')
        checkData(value)
        attrs.set(name, `aria-label="${escape(value)}"`)
        continue
      }
      safeField(name)
      const prop = meta.props.find(p => p.name === name)
      if (!prop && name !== 'class') throw new Error(`Нет свойства ${node.component}.${name}`)
      checkType(prop?.type, value)
      checkData(value, 0, name)
      if (name === 'class' && (typeof value !== 'string' || !/^[\w :/.!-]+$/.test(value.replaceAll('text-(--ui-color-accent-main-alert)', 'text-alert')))) throw new Error('Нужны классы оформления')
      if (['B24Icon', 'ProseIcon'].includes(node.component) && name === 'name' && !localIcon(value)) throw new Error('Нужна иконка bx24')
      attrs.set(name, typeof value === 'string'
        ? `${name}="${escape(value)}"`
        : `:${name}="${escape(literal(value))}"`)
    }
    if (creating && node.component === 'B24DescriptionList' && !node.slots?.description
      && !attrs.has('descriptionKey') && !attrs.has('labelKey')
      && !node.bind?.descriptionKey && !node.bind?.labelKey && meta.props.some(prop => prop.name === 'descriptionKey')) {
      // Only infer the key on a homogeneous, plain label/value list. Explicit
      // slots, keys, non-text data and partial edits must keep their semantics.
      const items: unknown = node.props?.items
      if (Array.isArray(items) && items.length && items.every(item =>
        item && typeof item.label === 'string' && typeof item.value === 'string'
        && Object.keys(item).length === 2
      )) attrs.set('descriptionKey', 'descriptionKey="value"')
    }
    if (node.disabledWhenEmpty) {
      if (!meta.props.some(p => p.name === 'disabled') || !Array.isArray(node.disabledWhenEmpty) || !node.disabledWhenEmpty.length) throw new Error('Нужны поля для проверки')
      attrs.set('disabled', `:disabled="${node.disabledWhenEmpty.map((id: unknown) => {
        const expression = variable(id)
        return `(!${expression} || (typeof ${expression} === 'string' && !${expression}.trim()))`
      }).join(' || ')}"`)
    }
    for (const [name, id] of entries(node.models ?? {})) {
      safeField(name)
      if (attrs.has(name) || !meta.props.some(p => p.name === name) || !meta.emits.some(e => e.name === 'update:' + name)) throw new Error('Нет такой модели ' + name)
      attrs.set(name, `v-model${name === 'modelValue' ? '' : ':' + name}="${read(id)}"`)
    }
    for (const [name, id] of entries(node.bind ?? {})) {
      safeField(name)
      if (/icon$/i.test(name) || (name === 'name' && node.component.endsWith('Icon')) || name === 'class') throw new Error('Нужно статическое значение')
      if (attrs.has(name) || !meta.props.some(p => p.name === name)) throw new Error('Проверь привязку ' + name)
      attrs.set(name, `:${name}="${read(id)}"`)
    }
    for (const [name, spec] of entries(node.events ?? {})) {
      if (!/^[a-z][\w:-]*$/.test(name) || !(meta.emits.some(e => e.name === name) || meta.props.some(p => p.name === 'on' + name[0]!.toUpperCase() + name.slice(1)))) throw new Error('Нет события ' + name)
      const actions = (Array.isArray(spec) ? spec : [spec]).map((action) => {
        const id = variable(action.state)
        if (name === 'click') written.add(id)
        if (action.from !== undefined) {
          if (Object.keys(action).some(key => !['state', 'from'].includes(key))
            || typeof fields.get(action.state) !== 'string' || typeof fields.get(action.from) !== 'string' || action.state === action.from) {
            throw new Error('Для копии нужны разные текстовые поля state и from текущего макета')
          }
          return `${id} = String(${variable(action.from)} ?? '')`
        }
        if (action.toggle === true) return `${id} = !${id}`
        if (action.push) {
          const pairs = entries(action.push).map(([field, source]) => {
            safeField(field)
            if (!/^(?:name|firstName|lastName|email|phone|title|label|description|status|role|department|position|company|city|date|price|value|id|age|amount|text|team|job|salary|manager|address|notes|category)$/.test(field)) throw new Error('Добавляй только текстовые поля записи')
            return `${field}: String(${variable(source)} ?? '')`
          })
          return `${id}.push({ ${pairs.join(', ')} })`
        }
        return `${id} = ${literal(action.value)}`
      })
      if (!actions.length || actions.length > 8) throw new Error('Нужно от 1 до 8 действий')
      attrs.set('@' + name, `@${name}="${escape(actions.join('; '))}"`)
    }
    if (creating) {
      // The sandbox locale may differ from the language of the generated table.
      if (node.component === 'B24Table' && node.models?.globalFilter && !attrs.has('empty') && !node.slots?.empty
        && meta.props.some(p => p.name === 'empty') && Array.isArray(node.props?.columns)
        && node.props.columns.some((column: unknown) => column && typeof column === 'object' && 'header' in column
          && typeof column.header === 'string' && /\p{Script=Cyrillic}/u.test(column.header))) {
        attrs.set('empty', 'empty="Ничего не найдено"')
      }
      // The model never chooses a remote image, including for required fields.
      const placeholder = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
      if (['B24ColorModeImage', 'B24ColorModeAvatar'].includes(node.component)) {
        for (const field of ['dark', 'light']) attrs.set(field, field + '="' + placeholder + '"')
      }
      if (node.component === 'ProseImg') attrs.set('src', 'src="' + placeholder + '"')
      const missing = meta.props.find(p => p.required && !attrs.has(p.name))
      if (missing && !(missing.name === 'editor' && node.component.startsWith('B24Editor'))) throw new Error(`Для ${node.component} нужно свойство ${missing.name}`)
    }
    return Object.fromEntries(attrs)
  }
  function slot(component: string, name: string, items?: unknown) {
    const dynamic = ['B24Tabs', 'B24Accordion'].includes(component) && Array.isArray(items) && items.some(item => item?.slot === name)
    if (!/^[a-z][\w-]*$/i.test(name) || !(dynamic || surface(component).slots.some(s => s.name === name)
      || (component === 'B24Table' && /-(?:cell|header|footer)$/.test(name)))) throw new Error('Нет слота ' + name)
    return name
  }
  function render(node: any, group: (items: unknown, slotName?: string) => string, parent?: string) {
    const attrs = Object.values(attributes(node, true))
    // A text-only status should take no space until the first result.
    if (feedbackState && textStatus(node) && node.bind.label === feedbackState) {
      attrs.push(`v-if="${variable(node.bind.label)} !== ''"`)
    }
    if (node.component === 'B24Editor') attrs.push('v-slot="{ editor }"')
    const start = [node.component, ...attrs].join(' ')
    if (Object.keys(node.cells ?? {}).length > 32) throw new Error('Слишком много ячеек')
    const children = entries(node.slots ?? {}).map(([name, children]) => {
      if (node.component === 'B24Editor' && name === 'default') return group(children)
      return `<template #${slot(node.component, name, node.props?.items)}>\n${group(children, name)}\n</template>`
    })
    if (node.cells) {
      if (node.component !== 'B24Table') throw new Error('Ячейки доступны только в таблице')
      for (const [column, field] of entries(node.cells)) {
        children.push(`<template #${key(column)}-cell="{ row }">{{ row.original.${key(field)} }}</template>`)
      }
    }
    if (node.items) {
      slot(node.component, 'default')
      children.unshift(group(node.items))
    }
    if (/^B24Editor(?:Toolbar|EmojiMenu|MentionMenu|SuggestionMenu|DragHandle)$/.test(node.component)) {
      const helper = `<${start} :editor="editor">${children.join('\n')}</${node.component}>`
      return parent === 'B24Editor' ? helper : `<B24Editor v-slot="{ editor }" :image="false">${helper}</B24Editor>`
    }
    if (node.component === 'B24ModalDialogClose') {
      return `<B24Modal title="Диалог"><B24Button label="Открыть" /><template #body><${start}>${children.join('') || '<B24Button label="Закрыть" />'}</B24ModalDialogClose></template></B24Modal>`
    }
    return children.length ? `<${start}>\n${children.join('\n')}\n</${node.component}>` : `<${start} />`
  }
  function target(node: Target) {
    surface(node.component)
    if (node.index !== undefined && (!Number.isInteger(node.index) || node.index < 0)) throw new Error('Неверный индекс')
    return { component: node.component, index: node.index, target: node.target }
  }
  function operations(nodes: any[], group: (items: unknown, parent: string, slotName?: string) => string): Operation[] {
    if (!Array.isArray(nodes) || !nodes.length || nodes.length > 16) throw new Error('Нужно от 1 до 16 операций')
    return nodes.map((node) => {
      const base = target(node)
      switch (node.op) {
        case 'promoActions':
          if (node.component !== 'B24PromoModal') throw new Error('Нужен B24PromoModal')
          slot(node.component, 'actions')
          return { ...base, op: 'promoActions' }
        case 'convert': {
          const next = node.component === 'B24Input' ? 'B24Textarea' : 'B24Input'
          if (!['B24Input', 'B24Textarea'].includes(node.component) || node.to?.component !== next) throw new Error('Можно заменить Input на Textarea и обратно')
          return { ...base, op: 'convert', to: target(node.to) }
        }
        case 'adapt':
          if (!['B24Icon', 'B24Button', 'B24PromoModal'].includes(node.component)) throw new Error('Адаптация для иконки, промо или кнопки')
          return { ...base, op: 'adapt' }
        case 'remove': return { ...base, op: 'remove' }
        case 'move': return { ...base, op: 'move', to: target(node.to) }
        case 'set': return { ...base, op: 'set', attributes: attributes(node, false) }
        case 'insert':
          slot(node.component, 'default')
          return { ...base, op: 'insert', content: group(node.items, node.component) }
        case 'slot': return { ...base, op: 'slot', slot: ['B24Tabs', 'B24Accordion'].includes(node.component) && /^[a-z][\w-]*$/i.test(node.slot) ? node.slot : slot(node.component, node.slot),
          checkItem: ['B24Tabs', 'B24Accordion'].includes(node.component) && !surface(node.component).slots.some(s => s.name === node.slot), content: group(node.items, node.component, node.slot) }
        default: throw new Error('Неизвестная операция')
      }
    })
  }
  return { declarations, render, operations, checkEffects }
}
