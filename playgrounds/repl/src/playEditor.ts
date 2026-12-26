import { confirmationCopy } from './confirmationEdit'
import type { Target } from './playTarget'
import type { Operation } from '../../../docs/server/utils/playCatalog'

type Compiler = Pick<typeof import('vue/compiler-sfc'), 'parse' | 'babelParse'>
export type Change = { component: string, field: string, target?: string, from: string, value: string }
export type Suggestion = { buttonName?: { label: string, value: string }, hideEmptyBadge?: true | string, ops?: Operation[], declarations?: string[], changes?: Change[], append?: string, code?: string }

const colors = new Map([
  ['success', 'air-primary-success'], ['danger', 'air-primary-alert'],
  ['primary', 'air-primary'], ['secondary', 'air-secondary-no-accent']
])

function template(compiler: Compiler, code: string) {
  if (code.length > 20000) throw new Error('Сократите App.vue до 20 000 знаков.')
  const { descriptor, errors } = compiler.parse(code)
  if (errors.length || !descriptor.template?.ast || descriptor.template.src || descriptor.template.lang) throw new Error('Проверьте разметку App.vue.')
  return { descriptor, block: descriptor.template, root: descriptor.template.ast }
}

// A generated screen may use a native heading instead of a component prop.
// Leave unrelated commands and component titles to the existing editor.
export function renameHeading(compiler: Compiler, before: string, request: string) {
  const match = /^(?:измени|поменяй|замени) (?:только )?заголовок «([^«»\r\n]{1,500})» на «([^«»\r\n]{1,500})»[.!]?$/i.exec(request)
  if (!match || !/<h[1-6][\s>]/i.test(before)) return
  const { root } = template(compiler, before)
  const normalize = (text: string) => text.trim().replace(/\s+/g, ' ')
  const from = normalize(match[1]!)
  const value = match[2]!
  const nodes = [...root.children].map(node => ({ node, scoped: false }))
  const matches: { start: number, end: number }[] = []
  let ambiguous = false
  for (const { node, scoped } of nodes) {
    if (node.type !== 1) continue
    const unsafe = scoped || node.props.some(p => p.type === 7 && ['slot', 'for', 'if', 'else-if', 'else', 'pre'].includes(p.name))
    nodes.push(...node.children.map(child => ({ node: child, scoped: unsafe })))
    if (node.tagType === 1 && node.props.some(p => p.type === 6 && p.name === 'title' && p.value && normalize(p.value.content) === from)) ambiguous = true
    if (node.tagType !== 0 || !/^h[1-6]$/.test(node.tag)) continue
    const child = node.children[0]
    if (node.children.length !== 1 || child?.type !== 2 || normalize(child.content) !== from) continue
    if (unsafe || node.props.some(p => p.type === 7)) ambiguous = true
    const { source, start } = child.loc
    matches.push({ start: start.offset + source.length - source.trimStart().length, end: start.offset + source.trimEnd().length })
  }
  if (!matches.length) return
  if (ambiguous || matches.length > 1) throw new Error('Нужен один статический заголовок вне повторов и условий.')
  if (normalize(value) === from) throw new Error('Заголовок уже содержит этот текст.')
  if (!from || !value.trim() || /[{}]/.test(value)) throw new Error('Укажите обычный текст заголовка.')
  const { start, end } = matches[0]!
  const escaped = value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  return before.slice(0, start) + escaped + before.slice(end)
}

// Patch only unambiguous static attributes. Dynamic bindings and script blocks stay intact.
function patch(compiler: Compiler, code: string, change: Change, selected?: Target) {
  const { root } = template(compiler, code)
  const { component, field, from, value } = change
  if (!/^B24[A-Z]\w+$/.test(component) || !['label', 'title', 'subtitle', 'description', 'placeholder', 'color', 'pulse'].includes(field)
    || typeof from !== 'string' || typeof value !== 'string' || value.length > 500) throw new Error('Недоступная правка.')
  const selectedNode = selected ? locate(root, selected) : undefined
  const attr = field === 'pulse' ? 'class' : field
  const queue = [...root.children]
  const edits: string[] = []
  for (const node of queue) {
    if (node.type !== 1) continue
    queue.push(...node.children)
    if (selectedNode && node !== selectedNode) continue
    if (node.tag.replaceAll('-', '').toLowerCase() !== component.toLowerCase()) continue
    if (node.props.some(p => p.type === 7 && p.name === 'bind' && (!p.arg || p.arg.type !== 4 || !p.arg.isStatic || p.arg.content === attr))) continue
    const prop = node.props.find(p => p.type === 6 && p.name === attr)
    const current = prop?.type === 6 ? prop.value?.content ?? '' : ''
    const target = node.props.find(p => p.type === 6 && p.name === 'label')
    if (change.target && (target?.type !== 6 || target.value?.content !== change.target)) continue
    if (field !== 'pulse' && current !== from) continue
    let next = value
    if (field === 'color' || field === 'pulse') {
      if (component !== 'B24Button') throw new Error('Изменить можно только кнопку.')
      if (field === 'color') next = colors.get(value) ?? ''
      else {
        const tokens = new Set(current.split(/\s+/).filter(Boolean))
        if (value === 'on') tokens.add('motion-safe:animate-pulse')
        else if (value === 'off') tokens.delete('motion-safe:animate-pulse')
        else throw new Error('Неизвестная анимация.')
        next = [...tokens].join(' ')
      }
    }
    if ((!next && field !== 'pulse') || /[{}]/.test(next)) throw new Error('Укажите обычный текст.')
    const escaped = next.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    const start = prop?.loc.start.offset ?? node.loc.start.offset + 1 + node.tag.length
    edits.push(code.slice(0, start) + (prop ? '' : ' ') + attr + '="' + escaped + '"' + code.slice(prop?.loc.end.offset ?? start))
  }
  if (edits.length !== 1) throw new Error('Не удалось однозначно выбрать элемент. Уточните подпись или измените привязку в редакторе.')
  return edits[0]!
}

type ElementNode = Extract<ReturnType<typeof template>['root']['children'][number], { type: 1 }>

function locate(root: ReturnType<typeof template>['root'], target: Pick<Operation, 'component' | 'index' | 'target'>) {
  const queue = [...root.children]
  const matches: ElementNode[] = []
  for (const node of queue) {
    if (node.type !== 1) continue
    queue.push(...node.children)
    if (node.tag.replaceAll('-', '').toLowerCase() !== target.component.toLowerCase()) continue
    if (target.target && !node.props.some(p => p.type === 6 && p.name === 'label' && p.value?.content === target.target)) continue
    matches.push(node)
  }
  matches.sort((a, b) => a.loc.start.offset - b.loc.start.offset)
  const node = matches[target.index ?? 0]
  if (!node || (target.index === undefined && matches.length !== 1)) throw new Error('Уточните номер компонента или подпись.')
  return node
}

// Migrate only the two legacy labels on a single unambiguous opening tag.
// The model never supplies a handler. Rebuild a literal local toast or decline.
function promoActions(compiler: Compiler, code: string, node: ElementNode, root: ReturnType<typeof template>['root']) {
  const invalid = () => new Error('Для переноса нужны две статические подписи, без готовых действий. Поддерживается только локальный тост с текстовым заголовком.')
  if (node.isSelfClosing || node.children.some(child => child.type === 1 && child.tag === 'template')) throw invalid()
  const edits: typeof node.props = []
  let primary = ''
  let secondary = ''
  let toast = ''
  const safe = (value: string) => {
    if (!value.trim() || /[<>{}"'&\\\n\r]/.test(value)) throw invalid()
    return value
  }
  for (const prop of node.props) {
    if (prop.type === 6) {
      if (prop.name === 'primary-label') primary = safe(prop.value?.content ?? '')
      else if (prop.name === 'secondary-label') secondary = safe(prop.value?.content ?? '')
      else if (/^(?:actions|onPrimary|onSecondary|primaryLabel|secondaryLabel|v-slot)$/i.test(prop.name)) throw invalid()
      else continue
    } else {
      if (prop.name === 'model' && prop.arg?.type === 4 && prop.arg.isStatic && prop.arg.content === 'open') continue
      if (prop.name === 'bind' && prop.arg?.type === 4 && prop.arg.isStatic && prop.arg.content === 'b24ui' && !prop.modifiers.length) continue
      if (prop.name !== 'on' || prop.arg?.type !== 4 || !prop.arg.isStatic || prop.arg.content !== 'primary'
        || prop.modifiers.length || prop.exp?.type !== 4 || toast) throw invalid()
      const title = /^toast\.add\(\s*\{\s*title\s*:\s*(['"])([^'"]+)\1\s*\}\s*\)\s*;?$/.exec(prop.exp.content.trim())?.[2]
      const { descriptor } = template(compiler, code)
      const block = descriptor.scriptSetup
      if (!title || !block || descriptor.script || !root.children.includes(node)) throw invalid()
      const statements = compiler.babelParse(block.content, { sourceType: 'module', plugins: ['typescript'] }).program.body
      const declared = statements.some(s => s.type === 'VariableDeclaration' && s.kind === 'const'
        && s.declarations.some(d => d.id.type === 'Identifier' && d.id.name === 'toast'
          && d.init?.type === 'CallExpression' && d.init.callee.type === 'Identifier'
          && d.init.callee.name === 'useToast' && !d.init.arguments.length))
      // Do not activate a custom useToast implementation or a reassigned method.
      const simpleSetup = statements.every((s) => {
        if (s.type === 'ImportDeclaration') return s.source.value === 'vue'
          && s.specifiers.every(spec => spec.type === 'ImportSpecifier' && spec.local.name === 'ref' && spec.imported.type === 'Identifier' && spec.imported.name === 'ref')
        return s.type === 'VariableDeclaration' && s.kind === 'const'
          && s.declarations.every(d => d.id.type === 'Identifier' && d.init?.type === 'CallExpression' && d.init.callee.type === 'Identifier'
            && ((d.id.name === 'toast' && d.init.callee.name === 'useToast' && !d.init.arguments.length)
              || (d.id.name === 'open' && d.init.callee.name === 'ref' && d.init.arguments.length === 1 && d.init.arguments[0]?.type === 'BooleanLiteral')))
      })
      if (!declared || !simpleSetup) throw invalid()
      // A trigger or a sibling can replace toast.add before the modal opens.
      const queue = [...root.children]
      for (const child of queue) {
        if (child.type === 5) throw invalid()
        if (child.type !== 1) continue
        queue.push(...child.children)
        for (const binding of child.props) {
          if (binding.type === 6 && /^on/i.test(binding.name)) throw invalid()
          if (binding.type !== 7 || binding === prop) continue
          if (binding.arg?.type !== 4 || !binding.arg.isStatic || binding.exp?.type !== 4 || binding.modifiers.length) throw invalid()
          const value = binding.exp.content.trim()
          if (binding.name === 'model' && binding.arg.content === 'open' && value === 'open') continue
          if (binding.name === 'bind' && binding.arg.content === 'b24ui' && value === '{ character: \'w-24 md:w-64\' }') continue
          if (binding.name !== 'on' || binding.arg.content !== 'click'
            || !/^toast\.add\(\s*\{\s*title\s*:\s*(['"])[^'"\\]+\1\s*\}\s*\)\s*;?$/.test(value)) throw invalid()
        }
      }
      toast = 'toast.add({ title: \'' + safe(title) + '\' }); '
    }
    edits.push(prop)
  }
  if (!primary || !secondary) throw invalid()
  const closeTag = node.loc.source.lastIndexOf('</')
  if (closeTag < 0) throw invalid()
  const position = node.loc.start.offset + closeTag
  const slot = [
    '<template #actions="{ close }">',
    '      <B24Button label="' + primary + '" @click="' + toast + 'close()" />',
    '      <B24Button label="' + secondary + '" color="air-secondary-no-accent" @click="close()" />',
    '    </template>'
  ].join('\n')
  let next = code.slice(0, position) + '  ' + slot + '\n  ' + code.slice(position)
  for (const prop of edits.reverse()) next = next.slice(0, prop.loc.start.offset).trimEnd() + next.slice(prop.loc.end.offset)
  return next
}

// A status announcement must not replace or nest an existing live region.
// Only inspect explicit template ancestors, not unrelated siblings.
function checkLiveStatus(root: ReturnType<typeof template>['root'], target: ElementNode) {
  const invalid = () => new Error('Проверьте привязку статуса и существующие области оповещения вручную.')
  if (!target.props.some(p => p.type === 7 && p.name === 'bind' && p.arg?.type === 4 && p.arg.isStatic
    && p.arg.content === 'label' && p.exp?.type === 4 && /^[a-z_$][\w$]*$/i.test(p.exp.content))) throw invalid()
  const queue = [...root.children]
  for (const node of queue) {
    if (node.type !== 1 || node.loc.start.offset > target.loc.start.offset || node.loc.end.offset < target.loc.end.offset) continue
    if (node.tag === 'output') throw invalid()
    for (const prop of node.props) {
      if (prop.type === 6) {
        if (/^aria-?live$/i.test(prop.name) || (prop.name.toLowerCase() === 'role' && /\b(?:alert|status|log|timer|marquee)\b/i.test(prop.value?.content ?? ''))) throw invalid()
      } else if (['if', 'else-if', 'else', 'show', 'for'].includes(prop.name)) throw invalid()
      else if ((prop.name === 'bind' || (prop.name === 'model' && prop.arg)) && (prop.arg?.type !== 4 || !prop.arg.isStatic || /^(?:key|role|aria-?live)$/i.test(prop.arg.content))) throw invalid()
    }
    queue.push(...node.children)
  }
}

function operate(compiler: Compiler, code: string, operation: Operation, reviewBase?: string, audit = false): string {
  const { root } = template(compiler, code)
  const node = locate(root, operation)
  const { start, end, source } = node.loc
  const replace = (a: number, b: number, value: string) => code.slice(0, a) + value + code.slice(b)
  switch (operation.op) {
    case 'promoActions':
      if (operation.component !== 'B24PromoModal') throw new Error('Нужен B24PromoModal.')
      return promoActions(compiler, code, node, root)
    case 'convert': {
      const name = operation.to?.component
      if (!((operation.component === 'B24Input' && name === 'B24Textarea') || (operation.component === 'B24Textarea' && name === 'B24Input'))
        || !node.isSelfClosing || node.props.some((prop) => {
        if (prop.type === 7 && prop.name === 'model') return !!prop.arg || !!prop.modifiers.length
        if (prop.type === 7 && prop.name === 'on' && prop.arg?.type === 4 && prop.arg.isStatic) return !['focus', 'blur', 'update:modelValue'].includes(prop.arg.content)
        const key = prop.type === 6 ? prop.name : prop.name === 'bind' && prop.arg?.type === 4 && prop.arg.isStatic ? prop.arg.content : ''
        return !['class', 'id', 'name', 'placeholder', 'disabled', 'required', 'aria-label', 'modelValue', 'model-value'].includes(key)
      })) throw new Error('Нужен одиночный Input или Textarea с совместимыми атрибутами и v-model без модификаторов.')
      return replace(start.offset + 1, start.offset + 1 + node.tag.length, name)
    }
    case 'adapt': {
      if (operation.component === 'B24PromoModal') {
        const custom = (el: ElementNode) => el.props.some(p => p.type === 7 && p.name === 'slot'
          && (p.arg?.type !== 4 || !p.arg.isStatic || p.arg.content === 'character'))
        if (custom(node) || node.children.some(c => c.type === 1 && custom(c))) throw new Error('Измените размер иллюстрации внутри слота character.')
        if (node.props.some(p => p.type === 6 ? p.name === 'b24ui' : p.name === 'bind' && (p.arg?.type !== 4 || !p.arg.isStatic || p.arg.content === 'b24ui'))) throw new Error('У окна уже настроены стили. Сохраните их при ручной правке.')
        const pos = start.offset + 1 + node.tag.length
        return replace(pos, pos, ' :b24ui="{ character: \'w-24 md:w-64\' }"')
      }
      const icon = operation.component === 'B24Icon'
      if (!icon && operation.component !== 'B24Button') throw new Error('Неподдерживаемый компонент.')
      if (node.props.some(prop => prop.type === 7 && prop.name === 'bind' && (prop.arg?.type !== 4 || !prop.arg.isStatic || prop.arg.content === 'class'))) throw new Error('Сохраните динамические классы.')
      const attr = node.props.find(prop => prop.type === 6 && prop.name === 'class')
      const tokens = attr?.type === 6 ? attr.value?.content.split(/\s+/) ?? [] : []
      const extra = icon ? ['size-20', 'md:size-32', 'max-w-full'] : ['w-full', 'sm:w-auto', 'max-w-full']
      const keep = tokens.filter(t => t && !(icon ? /^(?:(?:sm|md|lg|xl|2xl):)?(?:size|w|h|max-w)-/ : /^(?:(?:sm|md|lg|xl|2xl):)?(?:w|max-w)-/).test(t))
      const attributes: Record<string, string> = { class: 'class="' + [...keep, ...extra].join(' ').replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;') + '"' }
      if (icon) attributes.size = 'size=""'
      return operate(compiler, code, { ...operation, op: 'set', attributes })
    }
    case 'remove': return replace(start.offset, end.offset, '')
    case 'move': {
      const destination = locate(root, operation.to!)
      const containers = [root.children]
      for (const children of containers) {
        for (const child of children) {
          if (child.type === 1) containers.push(child.children)
        }
      }
      if (!containers.some(children => children.includes(node) && children.includes(destination))) throw new Error('Перенос возможен только внутри одного родителя.')
      const offset = destination.loc.start.offset
      if (offset >= start.offset && offset < end.offset) throw new Error('Нельзя перенести внутрь себя.')
      const position = offset < start.offset ? offset : offset - source.length
      const rest = replace(start.offset, end.offset, '')
      return rest.slice(0, position) + source + '\n' + rest.slice(position)
    }
    case 'set': {
      if (operation.attributes?.['aria-live']) {
        if (operation.component !== 'B24Badge' || Object.keys(operation.attributes).length !== 1
          || operation.attributes['aria-live'] !== 'aria-live="polite"') throw new Error('Нужна отдельная правка объявления статуса.')
        checkLiveStatus(root, node)
      }
      if (reviewBase !== undefined) {
        // Never patch the opening tag of an untouched neighbour, including
        // when the first edit shifted the indices by inserting another node.
        const last = node.props.at(-1)?.loc.end.offset ?? start.offset + node.tag.length + 1
        if (reviewBase.includes(code.slice(start.offset, last))) throw new Error('Элемент вне области правки.')
      }
      const patches = Object.entries(operation.attributes!).map(([name, value]) => {
        const existing = node.props.filter((prop) => {
          if (prop.type === 6) return prop.name.replaceAll('-', '').toLowerCase() === name.replaceAll('-', '').toLowerCase()
          if (!['bind', 'on', 'model'].includes(prop.name)) return false
          if (prop.name === 'model' && !prop.arg) return name === 'modelValue'
          if (!prop.arg || prop.arg.type !== 4 || !prop.arg.isStatic) throw new Error('Динамические аргументы требуют ручной проверки.')
          const field = (prop.name === 'on' ? '@' : '') + prop.arg.content
          return field.replaceAll('-', '').toLowerCase() === name.replaceAll('-', '').toLowerCase()
        })
        if (reviewBase !== undefined && existing.length) throw new Error('Самопроверка не заменяет существующие атрибуты.')
        if (audit && name === 'aria-label' && ['B24Input', 'B24Textarea', 'B24Button'].includes(operation.component) && !canAddName(root, node)) {
          throw new Error('Сначала проверьте существующую подпись в дереве доступности. Автоматическая замена имени отменена.')
        }
        const prop = existing[0]
        const expr = prop?.type === 7 && prop.exp?.type === 4 ? prop.exp.content : ''
        const managed = /^play_[a-zA-Z]\w*$/.test(expr) && code.includes('const ' + expr + ' = playRef(')
        const action = prop?.type === 7 && prop.name === 'on' && compiler.babelParse(expr).program.body.every(({ start, end }) => {
          const statement = expr.slice(start!, end!).replace(/;$/, '')
          const match = /^(play_[a-zA-Z]\w*)/.exec(statement)
          if (!match || !code.includes('const ' + match[1] + ' = playRef(')) return false
          const rest = statement.slice(match[0].length)
          if (rest.startsWith(' = ')) return rest === ' = !' + match[1] || isLiteral(rest.slice(3))
          return rest.startsWith('.push({ ') && rest.endsWith(' })') && rest.slice(8, -3).split(', ').every(pair => /^[a-zA-Z]\w*: String\(play_[a-zA-Z]\w* \?\? ''\)$/.test(pair))
        })
        if (existing.length > 1 || (prop?.type === 7 && !(prop.name === 'bind' && isLiteral(expr)) && !managed && !action)) throw new Error('Существующую привязку или событие нужно проверить вручную.')
        const pos = prop?.loc.start.offset ?? start.offset + node.tag.length + 1
        if (operation.component === 'B24Icon' && name === 'size' && value === 'size=""') {
          if (prop?.type === 6 && prop.name !== 'size') throw new Error('Неоднозначный атрибут размера.')
          if (prop?.type === 7 && (prop.name !== 'bind' || prop.arg?.type !== 4 || prop.arg.content !== 'size' || !isLiteral(expr))) throw new Error('Сохраните привязку размера иконки.')
          return { pos, end: prop?.loc.end.offset ?? pos, value: '' }
        }
        return { pos, end: prop?.loc.end.offset ?? pos, value: prop ? value : ' ' + value }
      })
      for (const patch of patches.sort((a, b) => b.pos - a.pos)) code = replace(patch.pos, patch.end, patch.value)
      return code
    }
    case 'insert':
    case 'slot': {
      let content = operation.content!
      const replaceEditor = operation.component === 'B24Editor' && operation.op === 'slot' && operation.slot === 'default'
      if (operation.component === 'B24Editor' && (replaceEditor || content.includes(':editor="editor"'))) {
        const scoped = node.props.find(prop => prop.type === 7 && prop.name === 'slot')
        const hasEditor = (text: string) => /^\{\s*(?:handlers\s*,\s*)?editor(?:\s*,\s*handlers)?\s*(?:,\s*)?\}$/.test(text)
        for (const child of node.children) {
          if (child.type !== 1 || child.tag !== 'template') continue
          const slot = child.props.find(p => p.type === 7 && p.name === 'slot' && p.arg?.type === 4 && p.arg.content === 'default')
          if (slot?.type !== 7) continue
          if (!slot.exp) {
            const pos = slot.loc.end.offset
            return operate(compiler, replace(pos, pos, '="{ editor }"'), operation)
          }
          if (slot.exp.type !== 4 || !hasEditor(slot.exp.content)) throw new Error('Проверьте область видимости editor.')
          if (child.isSelfClosing) return replace(child.loc.end.offset - 2, child.loc.end.offset, '>\n' + content + '\n</template>')
          const at = child.loc.start.offset + child.loc.source.lastIndexOf('</')
          const from = replaceEditor ? child.children[0]?.loc.start.offset ?? at : at
          return replace(from, at, '\n' + content + '\n')
        }
        if (!scoped) {
          const position = start.offset + node.tag.length + 1
          const updated = replace(position, position, ' v-slot="{ editor }"')
          return operate(compiler, updated, operation)
        }
        if (scoped.type !== 7 || scoped.exp?.type !== 4 || !hasEditor(scoped.exp.content)) throw new Error('Проверьте область видимости editor.')
      }
      if (replaceEditor && !node.isSelfClosing) {
        const at = start.offset + source.lastIndexOf('</')
        return replace(node.children[0]?.loc.start.offset ?? at, at, '\n' + content + '\n')
      }
      if (operation.op === 'slot' && !replaceEditor) {
        const child = node.children.find(c => c.type === 1 && c.tag === 'template' && c.props.some(p => p.type === 7 && p.name === 'slot' && p.arg?.type === 4 && p.arg.isStatic && p.arg.content === operation.slot))
        if (operation.checkItem && !child) {
          const items = node.props.find(p => p.type === 7 && p.name === 'bind' && p.arg?.type === 4 && p.arg.content === 'items')
          const raw = items?.type === 7 && items.exp?.type === 4 ? items.exp.content : ''
          const statement = compiler.babelParse(raw).program.body[0]
          const list = statement?.type === 'ExpressionStatement' && statement.expression
          if (!list || list.type !== 'ArrayExpression' || !list.elements.some(item => item?.type === 'ObjectExpression'
            && item.properties.some(p => p.type === 'ObjectProperty' && !p.computed
              && ((p.key.type === 'Identifier' && p.key.name === 'slot') || (p.key.type === 'StringLiteral' && p.key.value === 'slot'))
              && p.value.type === 'StringLiteral' && p.value.value === operation.slot))) throw new Error('В items нет такого слота.')
        }
        content = `<template #${operation.slot}>\n${content}\n</template>`
        if (child) return replace(child.loc.start.offset, child.loc.end.offset, content)
      }
      if (node.isSelfClosing) return replace(end.offset - 2, end.offset, `>\n${content}\n</${node.tag}>`)
      const pos = start.offset + source.lastIndexOf('</')
      return replace(pos, pos, '\n' + content + '\n')
    }
  }
}

function isLiteral(text: string) {
  try {
    JSON.parse(text)
    return true
  } catch {
    return false
  }
}

function addState(compiler: Compiler, code: string, declarations: string[]) {
  const { descriptor } = template(compiler, code)
  const block = descriptor.scriptSetup
  if (block?.src || block?.attrs.generic || (block && !['ts', 'js', undefined].includes(block.lang))) throw new Error('Нужен обычный script setup.')
  const prelude = 'import { ref as playRef } from \'vue\''
  const imported = block && compiler.babelParse(block.content, { sourceType: 'module', plugins: ['typescript'] }).program.body.some(statement =>
    statement.type === 'ImportDeclaration' && statement.source.value === 'vue' && statement.importKind !== 'type'
    && statement.specifiers.some(spec => spec.type === 'ImportSpecifier' && spec.importKind !== 'type' && spec.imported.type === 'Identifier' && spec.imported.name === 'ref' && spec.local.name === 'playRef'))
  const state = [...(imported ? [] : [prelude]), ...declarations].join('\n')
  if (!block) return `<script setup${descriptor.script?.lang === 'ts' ? ' lang="ts"' : ''}>\n${state}\n</script>\n${code}`
  const offset = block.loc.start.offset
  return code.slice(0, offset) + '\n' + state + '\n' + code.slice(offset)
}

// Verify the final draft, including review edits and parent replacement.
export function preserveBadgeResults(compiler: Compiler, before: string, after: string) {
  if (!before.includes('play_')) return
  function bindings(code: string) {
    const queue = [...template(compiler, code).root.children]
    const counts = new Map<string, number>()
    for (const node of queue) {
      if (node.type !== 1) continue
      queue.push(...node.children)
      if (node.tagType !== 1 || !/^b24-?badge$/i.test(node.tag)) continue
      for (const p of node.props) {
        if (p.type !== 7 || p.name !== 'bind' || p.arg?.type !== 4 || !p.arg.isStatic || p.arg.content !== 'label' || p.exp?.type !== 4) continue
        const name = p.exp.content.trim()
        if (/^play_\w+$/.test(name)) counts.set(name, (counts.get(name) ?? 0) + 1)
      }
    }
    return counts
  }
  const expected = bindings(before)
  if (!expected.size) return
  const actual = bindings(after)
  for (const [name, count] of expected) {
    if ((actual.get(name) ?? 0) < count) throw new Error('Сохраните привязку результата B24Badge. Для удаления нужен прямой запрос.')
  }
}

// This local edit never accepts a model-supplied expression or a target index.
function hideEmptyBadge(compiler: Compiler, code: string, expected: true | string) {
  const { root, descriptor } = template(compiler, code)
  const block = descriptor.scriptSetup
  const invalid = () => new Error('Нужна одна метка с пустым текстовым состоянием Play.')
  if (!block || block.src || block.attrs.generic || block.lang !== 'ts') throw invalid()
  const statements = compiler.babelParse(block.content, { sourceType: 'module', plugins: ['typescript'] }).program.body
  const imported = statements.some(statement => statement.type === 'ImportDeclaration' && statement.source.value === 'vue'
    && statement.importKind !== 'type' && statement.specifiers.some(spec => spec.type === 'ImportSpecifier' && spec.importKind !== 'type'
      && spec.imported.type === 'Identifier' && spec.imported.name === 'ref' && spec.local.name === 'playRef'))
  if (!imported) throw invalid()
  const matches: { offset: number, name: string }[] = []
  const queue = [...root.children]
  for (const node of queue) {
    if (node.type !== 1 || node.props.some(prop => prop.type === 7 && ['slot', 'for', 'if', 'else', 'else-if'].includes(prop.name))) continue
    // Do not hide an as-child trigger or the only content of a control.
    if (['main', 'div', 'section', 'article', 'B24Card'].includes(node.tag)
      && node.props.every(prop => prop.type === 6 && !/^(?:on|role|tabindex)/i.test(prop.name))) queue.push(...node.children)
    if (node.tag !== 'B24Badge' || !node.isSelfClosing || node.props.some(prop =>
      prop.type === 6
        ? !['class', 'color', 'size', 'variant'].includes(prop.name)
        : prop.name !== 'bind' || prop.arg?.type !== 4 || !prop.arg.isStatic || prop.arg.content !== 'label' || prop.modifiers.length
    )) continue
    const binding = node.props.find(prop => prop.type === 7)
    if (!binding || binding.type !== 7 || binding.exp?.type !== 4) continue
    const name = binding.exp.content
    if (!/^play_[a-zA-Z]\w{0,48}$/.test(name)) continue
    if (statements.some(statement => statement.type === 'VariableDeclaration' && statement.kind === 'const'
      && statement.declarations.some(({ id, init }) => id.type === 'Identifier' && id.name === name && init?.type === 'CallExpression'
        && init.callee.type === 'Identifier' && init.callee.name === 'playRef' && init.arguments.length === 1
        && init.arguments[0]?.type === 'StringLiteral' && init.arguments[0].value === ''))) {
      matches.push({ offset: node.loc.start.offset + '<B24Badge'.length, name })
    }
  }
  if (matches.length !== 1) throw invalid()
  const { offset, name } = matches[0]!
  if (expected !== true && expected !== name) throw invalid()
  return code.slice(0, offset) + ` v-if="${name} !== ''"` + code.slice(offset)
}

// Bind the accepted accessible name to the visible label, never to a guessed index.
function nameButton(compiler: Compiler, before: string, label: string, value: string) {
  const invalid = () => new Error('Проверьте подпись кнопки и её доступное имя.')
  if (!label.trim() || !value.trim().toLowerCase().includes(label.trim().toLowerCase())
    || value.length > 200 || /[{}\p{Cc}]/u.test(value)) throw invalid()
  const { root } = template(compiler, before)
  const button = locate(root, { component: 'B24Button', target: label })
  if (button.tagType !== 1) throw invalid()
  const queue = [...root.children]
  for (const node of queue) {
    if (node.type !== 1 || node.loc.start.offset > button.loc.start.offset || node.loc.end.offset < button.loc.end.offset) continue
    if (node.props.some(p => p.type === 7 && (p.name === 'for' || (p.name === 'slot'
      && (p.arg?.type !== 4 || !p.arg.isStatic || !['body', 'footer', 'actions'].includes(p.arg.content)))))) throw invalid()
    if (node !== button && node.tagType === 1 && !/^(?:B24|b24-)(?:Modal|Slideover|PromoModal|promo-modal|Card|Container)$/i.test(node.tag)) throw invalid()
    queue.push(...node.children)
  }
  if (button.children.length || button.props.some(p => p.type === 6
    ? /^aria-?label(?:ledby)?$/i.test(p.name)
    : (p.name === 'bind' || (p.name === 'model' && p.arg)) && (p.arg?.type !== 4 || !p.arg.isStatic || /^(?:label|aria-?label(?:ledby)?)$/i.test(p.arg.content)))) throw invalid()
  const pos = button.loc.start.offset + 1 + button.tag.length
  const escaped = value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  return before.slice(0, pos) + ' aria-label="' + escaped + '"' + before.slice(pos)
}

export class UnchangedEdit extends Error {}

export function prepareChange(compiler: Compiler, before: string, result: Suggestion, selected?: Target, reviewBase?: string, audit = false) {
  if (result.ops?.some(op => op.op === 'convert' || op.op === 'promoActions' || op.attributes?.['aria-live']) && (result.ops.length !== 1 || result.changes?.length || result.append || result.code || result.declarations?.length)) throw new Error('Эту правку нужно выполнить отдельной операцией.')
  if (selected) {
    const { root } = template(compiler, before)
    const node = locate(root, selected)
    const op = result.ops?.[0]
    if (node.loc.start.offset !== selected.offset || result.append || result.code || result.declarations?.length
      || (result.ops?.length ?? 0) + (result.changes?.length ?? 0) !== 1
      || (op && (!['set', 'convert', 'adapt', 'promoActions'].includes(op.op) || op.component !== selected.component
        || (op.target && !node.props.some(p => p.type === 6 && p.name === 'label' && p.value?.content === op.target))
        || (op.index !== undefined && op.index !== selected.index)))) {
      throw new Error('Нужна одна точечная правка выбранного компонента.')
    }
    if (op) result = { ops: [{ ...op, index: selected.index, target: undefined }] }
  }
  if (result.buttonName) {
    if (selected || reviewBase || Object.keys(result).length !== 1) throw new Error('Доступное имя добавляется отдельной правкой.')
    const next = nameButton(compiler, before, result.buttonName.label, result.buttonName.value)
    template(compiler, next)
    return next
  }
  if (result.hideEmptyBadge && (selected || reviewBase || Object.keys(result).length !== 1)) throw new Error('Скрытие метки применяется отдельно.')
  let code = result.hideEmptyBadge ? hideEmptyBadge(compiler, before, result.hideEmptyBadge) : result.code ?? before
  for (const change of result.changes ?? []) code = patch(compiler, code, change, selected)
  for (const operation of result.ops ?? []) code = operate(compiler, code, operation, reviewBase, audit || reviewBase !== undefined)
  if (result.declarations) code = addState(compiler, code, result.declarations)
  if (result.append) {
    const { block } = template(compiler, code)
    const end = block.loc.end.offset
    const prefix = code.slice(0, end)
    code = block.content === '' && prefix.endsWith('/>')
      ? prefix.slice(0, -2) + '>\n' + result.append + '\n</template>' + code.slice(end)
      : prefix + '\n' + result.append + '\n' + code.slice(end)
  }
  const confirmation = confirmationCopy(before)
  if (confirmation) {
    if (confirmationCopy(code)?.shape !== confirmation.shape) throw new Error('Сохраните сценарий подтверждения, обработчики, состояние и слоты. Меняйте только текст title, description или label.')
  }
  if (code === before) throw new UnchangedEdit('В примере уже есть эти изменения.')
  template(compiler, code)
  return code
}

// Follow up on one offer in prose, never on quoted code or a choice of alternatives.
export function playOffer(message: string) {
  if (/`{4}|~{3}/.test(message)) return
  const prose = message.split('```').filter((_, i) => i % 2 === 0).join('\n')
  const offers = prose.split(/\r?\n|[.!?]\s+/)
    .map(line => line.trim().replace(/^(?:[-•]|\d+\))\s+/, ''))
    .filter(line => /^(?:предлагаю|могу) (?:добавить|исправить|заменить|увеличить|уменьшить|обновить|поменять|изменить|убрать|нарисовать|собрать|создать|перенести|настроить|сделать) /i.test(line))
  if (offers.length !== 1 || /\s(?:или|либо)\s/i.test(offers[0]!) || offers[0]!.length > 1500) return
  return offers[0]
}

export function difference(before: string, after: string) {
  const a = before.split('\n')
  const b = after.split('\n')
  let start = 0
  while (start < a.length && a[start] === b[start]) start++
  while (a.length > start && b.length > start && a.at(-1) === b.at(-1)) {
    a.pop()
    b.pop()
  }
  return [...a.slice(start).map(line => '- ' + line), ...b.slice(start).map(line => '+ ' + line)].join('\n')
}

// Treat the model's target as a hint. Never insert a fragment returned
// by the provider or replace an accessible name supplied by the author.
export function proposeName(compiler: Compiler, code: string, fix: { component: string, index: number, name: string }) {
  if (!['B24Input', 'B24Textarea', 'B24Button'].includes(fix.component) || !Number.isInteger(fix.index)
    || fix.index < 0 || fix.index > 79 || typeof fix.name !== 'string' || !fix.name.trim() || fix.name.length > 120
    || /[<>{}"'&\\\p{Cc}\p{Bidi_Control}]/u.test(fix.name)) return
  const { root } = template(compiler, code)
  const node = locate(root, fix)
  if (!canAddName(root, node)) return
  const at = node.loc.start.offset + node.tag.length + 1
  return code.slice(0, at) + ' aria-label="' + fix.name.trim() + '"' + code.slice(at)
}

function canAddName(root: ReturnType<typeof template>['root'], node: ElementNode) {
  const queue = [...root.children]
  for (const el of queue) {
    if (el.type !== 1) continue
    if (el.tag === 'label' && el.props.some(p => p.type === 6 ? p.name === 'for' : p.name === 'bind')) return false
    if (el.loc.start.offset <= node.loc.start.offset && el.loc.end.offset >= node.loc.end.offset
      && (['label', 'b24formfield'].includes(el.tag.replaceAll('-', '').toLowerCase()) || el.props.some(p => p.type === 7 && ['for', 'slot'].includes(p.name)))) return false
    queue.push(...el.children)
  }
  if (node.children.length || node.props.some(p => p.type === 6
    ? /^(?:label|aria-label|aria-labelledby|title)$/i.test(p.name)
    : p.name === 'bind' && (!p.arg || p.arg.type !== 4 || !p.arg.isStatic || /^(?:label|aria-?label(?:ledby)?|title)$/i.test(p.arg.content)))) return false
  return true
}
