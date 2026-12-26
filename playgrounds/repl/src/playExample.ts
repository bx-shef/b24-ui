import type { SFCParseResult } from 'vue/compiler-sfc'

// Use the REPL compiler's syntax tree. Never mount the example or evaluate bindings here.
export function describeExample({ descriptor }: SFCParseResult) {
  const root = descriptor.template?.ast
  if (!root) return
  const components = new Map<string, string>()
  const tags = new Set<string>()
  let promo: string | undefined
  let standalonePromo = false
  const queue = [...root.children]
  for (const node of queue) {
    if (node.type !== 1) continue // Element
    queue.push(...node.children)
    if (/^(?:b24|prose)/i.test(node.tag)) tags.add(node.tag)
    else if (!['button', 'form', 'input'].includes(node.tag)) continue
    const name = node.tag.replace(/-/g, '').toLowerCase().replace(/^b24/, '')
    if (components.has(name)) continue
    if (name === 'promomodal') {
      const labels = new Map<string, string>()
      for (const prop of node.props) {
        if (prop.type === 6 && prop.value) labels.set(prop.name, prop.value.content.slice(0, 80))
      }
      const headings = ['title', 'subtitle'].map(key => labels.get(key)).filter(Boolean)
      const actions = ['primary-label', 'secondary-label'].map(key => labels.get(key))
      if (actions.every(Boolean)) {
        standalonePromo = root.children.filter(item => item.type === 1).length === 1 && root.children.includes(node)
          && node.children.filter(item => item.type === 1).length <= 1
          && node.children.every(item => item.type !== 1 || /^(?:b24-?button|button)$/i.test(item.tag))
        promo = (headings.length ? 'В окне «' + headings.join('» — «') + '»' : 'В окне')
          + ' нет кнопок «' + actions.join('» и «') + '».'
      }
    }
    const attr = node.props.find(prop => prop.type === 6 && ['title', 'label', 'placeholder'].includes(prop.name))
    const text = attr?.type === 6 ? attr.value?.content : undefined
    components.set(name, text ? ` «${text.slice(0, 64)}»` : '')
  }

  const componentsInTemplate = [...tags].slice(0, 64)
  const details = tags.size > 1 ? ` Компоненты: ${[...tags].slice(0, 5).join(', ')}.` : ''
  const button = components.get('button')
  const action = button === undefined ? '' : ` и кнопка${button}`
  for (const [key, title] of [['promomodal', 'промоокно'], ['modal', 'модальное окно'], ['slideover', 'выдвижная панель']] as const) {
    if (components.has(key)) return {
      tags: componentsInTemplate,
      promo, standalonePromo,
      summary: `В примере ${title}${components.get(key)}${action}.${details}`,
      ideas: key === 'promomodal'
        ? ['Как сократить описание?', 'Какой заголовок выбрать?']
        : ['Как пояснить действие?', 'Как закрывать окно?']
    }
  }
  const field = components.get('formfield') || components.get('input') || ''
  if (components.has('form') || components.has('input')) return {
    tags: componentsInTemplate,
    summary: `В примере ${components.has('form') ? 'форма' + (field ? ' с полем' : '') : 'поле ввода'}${field}${action}.${details}`,
    ideas: ['Как упростить ввод?', 'Как показать ошибки?']
  }
  if (button !== undefined) return {
    tags: componentsInTemplate,
    summary: `В примере кнопка${button}.${details}`,
    ideas: ['Как анимировать кнопку?', 'Как открыть окно по нажатию?']
  }
  if (tags.size) return {
    tags: componentsInTemplate,
    summary: `В шаблоне есть ${[...tags].slice(0, 4).join(', ')}.`,
    ideas: ['Как упростить макет?', 'Как выделить главное?']
  }
}
