import { babelParse, parse } from 'vue/compiler-sfc'
import { readDocument } from './projectDocument'

type Value = string | boolean | number
type Scope = Map<string, number>
type Action = { index: number, delta: number } | { index: number, set: Value }
export type View = { text?: string, index?: number, tag?: string, attrs?: Record<string, string>, action?: Action, visible?: number, children?: View[] }
export type Scene = { values: Value[], nodes: View[] }

function deny(): never {
  throw new Error('Просмотр поддерживает простую разметку, кнопки, данные и локальный счётчик. Остальной код доступен как текст.')
}

function statements(source: string) {
  return babelParse(source, { sourceType: 'module', plugins: ['typescript'] }).program.body
}

type Statement = ReturnType<typeof statements>[number]
type Expression = NonNullable<Extract<Statement, { type: 'VariableDeclaration' }>['declarations'][number]['init']>

function scalar(node: Expression): Value {
  if (node.type === 'StringLiteral' || node.type === 'BooleanLiteral' || node.type === 'NumericLiteral') return node.value
  return deny()
}

// Interpret a small declarative subset. No user JS, CSS, URLs or Vue
// expressions cross the worker boundary. Bound expansion of local components.
export function guestProgram(input: Record<string, string>): Scene {
  const files = readDocument(new TextEncoder().encode(JSON.stringify(['b24-play/1', Object.entries(input)])))
  const values: Value[] = []
  const visited = new Set<string>()
  const stack = new Set<string>()
  let remaining = 400
  function component(name: string): View[] {
    if (stack.has(name) || --remaining < 0) return deny()
    stack.add(name)
    visited.add(name)
    const source = files[name]
    if (!source) return deny()
    const { descriptor, errors } = parse(source)
    const { template, scriptSetup } = descriptor
    if (errors.length || !template?.ast || Object.keys(template.attrs).length || descriptor.script || descriptor.styles.length
      || descriptor.customBlocks.length || (scriptSetup && Object.keys(scriptSetup.attrs).some(k => !['setup', 'lang'].includes(k)))) return deny()
    const scope: Scope = new Map()
    const mutable = new Set<string>()
    const actions = new Map<string, Action>()
    const components = new Map<string, string>()
    function declare(key: string, value: Value, writable = false) {
      if (scope.has(key) || values.length >= 400) return deny()
      scope.set(key, values.push(value) - 1)
      if (writable) mutable.add(key)
    }
    const lookup = (key: string) => scope.get(key) ?? deny()
    function action(expr: string): Action {
      const handler = actions.get(expr)
      if (handler) return handler
      const match = /^([a-z]\w*)(\+\+|--| = (?:true|false|\d+))$/.exec(expr)
      if (!match || !mutable.has(match[1]!)) return deny()
      const index = lookup(match[1]!)
      const operation = match[2]!
      if (operation.startsWith(' = ')) {
        const set: Value = JSON.parse(operation.slice(3))
        if (typeof values[index] !== typeof set) return deny()
        return { index, set }
      }
      if (typeof values[index] !== 'number') return deny()
      return { index, delta: operation === '++' ? 1 : -1 }
    }
    let importsRef = false
    const setup = scriptSetup?.content ?? ''
    for (const s of statements(setup)) {
      if (s.type === 'ImportDeclaration') {
        if (s.importKind === 'type') return deny()
        const path = s.source.value
        const spec = s.specifiers[0]
        if (path === 'vue' && s.specifiers.length === 1 && spec?.type === 'ImportSpecifier'
          && spec.importKind !== 'type' && spec.imported.type === 'Identifier' && spec.imported.name === 'ref' && spec.local.name === 'ref') {
          importsRef = true
          continue
        }
        if (!/^\.\/[a-zA-Z][\w-]*\.(?:ts|vue)$/.test(path)) return deny()
        const target = path.slice(2)
        if (!files[target]) return deny()
        if (target.endsWith('.vue')) {
          if (s.specifiers.length !== 1 || spec?.type !== 'ImportDefaultSpecifier' || !/^[A-Z]\w*$/.test(spec.local.name)) return deny()
          components.set(spec.local.name, target)
        } else {
          visited.add(target)
          const exports = new Map<string, Value>()
          for (const item of statements(files[target]!)) {
            if (item.type !== 'ExportNamedDeclaration' || item.declaration?.type !== 'VariableDeclaration' || item.declaration.kind !== 'const') return deny()
            for (const d of item.declaration.declarations) {
              if (d.id.type !== 'Identifier' || !d.init) return deny()
              exports.set(d.id.name, scalar(d.init))
            }
          }
          for (const part of s.specifiers) {
            if (part.type !== 'ImportSpecifier' || part.importKind === 'type' || part.imported.type !== 'Identifier') return deny()
            declare(part.local.name, exports.get(part.imported.name) ?? deny())
          }
        }
      } else if (s.type === 'VariableDeclaration' && s.kind === 'const') {
        for (const d of s.declarations) {
          if (!d.init || d.id.type !== 'Identifier') return deny()
          const init = d.init
          if (importsRef && init.type === 'CallExpression' && init.callee.type === 'Identifier' && init.callee.name === 'ref' && init.arguments.length === 1) {
            declare(d.id.name, scalar(init.arguments[0] as Expression), true)
          } else declare(d.id.name, scalar(init))
        }
      } else if (s.type === 'FunctionDeclaration' && s.id) {
        const match = /^function [a-z]\w*\(\)\s*\{\s*([a-z]\w*)\.value(\+\+|--| = (?:true|false|\d+));?\s*\}$/.exec(setup.slice(s.start!, s.end!))
        if (!match) return deny()
        actions.set(s.id.name, action(match[1]! + match[2]!))
      } else return deny()
    }
    type Child = NonNullable<typeof template.ast>['children'][number]
    function render(nodes: Child[], depth: number, conditional = false): View[] {
      if (depth > 24) return deny()
      const result: View[] = []
      for (const node of nodes) {
        if (--remaining < 0) return deny()
        if (node.type === 3) continue
        if (node.type === 2) result.push({ text: node.content })
        else if (node.type === 5) result.push({ index: lookup(node.content.loc.source.trim()) })
        else if (node.type === 1) {
          const child = components.get(node.tag)
          if (child) {
            if (conditional || node.props.length || node.children.length) return deny()
            result.push(...component(child))
            continue
          }
          if (!['main', 'section', 'div', 'span', 'p', 'strong', 'h1', 'h2', 'h3', 'ul', 'li', 'B24Button', 'B24Badge'].includes(node.tag)) return deny()
          const attrs: Record<string, string> = {}
          const view: View = { tag: node.tag, attrs }
          for (const prop of node.props) {
            if (prop.type === 6 && prop.value) {
              if (prop.name === 'class' && /^[\w :-]+$/.test(prop.value.content)) attrs.class = prop.value.content
              else if (node.tag.startsWith('B24') && ['label', 'size', 'color'].includes(prop.name)) attrs[prop.name] = prop.value.content
              else return deny()
            } else if (prop.type === 7 && !prop.modifiers.length && prop.exp?.type === 4) {
              if (prop.name === 'if' && !prop.arg) view.visible = lookup(prop.exp.content.trim())
              else if (node.tag === 'B24Button' && prop.name === 'on' && prop.arg?.type === 4 && prop.arg.isStatic && prop.arg.content === 'click') {
                view.action = action(prop.exp.content.trim())
              } else return deny()
            } else return deny()
          }
          view.children = render(node.children, depth + 1, conditional || view.visible !== undefined)
          result.push(view)
        } else return deny()
      }
      return result
    }
    const result = render(template.ast.children, 0)
    stack.delete(name)
    return result
  }
  const nodes = component('App.vue')
  if (visited.size !== Object.keys(files).length || JSON.stringify({ values, nodes }).length > 96000) return deny()
  return { values, nodes }
}
