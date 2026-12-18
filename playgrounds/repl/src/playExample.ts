import type { SFCParseResult } from 'vue/compiler-sfc'

// Use the REPL compiler's syntax tree. Never mount the example or evaluate bindings here.
export function describeExample({ descriptor }: SFCParseResult) {
  const root = descriptor.template?.ast
  if (!root) return
  const components = new Map<string, string>()
  const tags = new Set<string>()
  let primary = ''
  const queue = [...root.children]
  for (const node of queue) {
    if (node.type !== 1) continue // Element
    queue.push(...node.children)
    if (/^b24/i.test(node.tag)) tags.add(node.tag)
    const name = node.tag.replace(/-/g, '').toLowerCase().replace(/^b24/, '')
    if (components.has(name)) continue
    if (name === 'promomodal') {
      const prop = node.props.find(prop => prop.type === 6 && prop.name === 'primary-label')
      if (prop?.type === 6 && prop.value) primary = ` Основное действие — «${prop.value.content.slice(0, 64)}».`
    }
    const attr = node.props.find(prop => prop.type === 6 && ['title', 'label', 'placeholder'].includes(prop.name))
    const text = attr?.type === 6 ? attr.value?.content : undefined
    components.set(name, text ? ` «${text.slice(0, 64)}»` : '')
  }

  const button = components.get('button')
  const action = button === undefined ? '' : ` и кнопка${button}`
  for (const [key, title] of [['promomodal', 'промоокно'], ['modal', 'модальное окно'], ['slideover', 'выдвижная панель']] as const) {
    if (components.has(key)) return {
      summary: `В примере ${title}${components.get(key)}${action}.${primary}`,
      ideas: key === 'promomodal'
        ? ['Сократи описание', 'Предложи новый заголовок']
        : ['Добавь пояснение в окно', 'Добавь кнопку «Закрыть»']
    }
  }
  const field = components.get('formfield') || components.get('input') || ''
  if (components.has('form') || components.has('input')) return {
    summary: `В примере ${components.has('form') ? 'форма' + (field ? ' с полем' : '') : 'поле ввода'}${field}${action}.`,
    ideas: ['Добавь поле для телефона', 'Добавь флажок согласия']
  }
  if (button !== undefined) return {
    summary: `В примере кнопка${button}.`,
    ideas: ['Добавь анимацию кнопки', 'Открой модальное окно по нажатию']
  }
  if (tags.size) return {
    summary: `В шаблоне есть ${[...tags].slice(0, 4).join(', ')}.`,
    ideas: ['Добавь заголовок', 'Добавь кнопку «Подробнее»']
  }
}
