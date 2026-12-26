import type { babelParse, SFCParseResult } from 'vue/compiler-sfc'

type Statement = ReturnType<typeof babelParse>['program']['body'][number]
type Template = NonNullable<NonNullable<SFCParseResult['descriptor']['template']>['ast']>
type Element = Extract<Template['children'][number], { type: 1 }>
type Unit = { names: string[], code: string, stmt: Statement, imported: boolean }

// When the dependency graph crosses the boundary, the parent keeps all
// declarations. The child receives only bindings used directly in its template.
export function sharedBlock(root: Element, units: Unit[]) {
  const deny = (): never => {
    throw new Error('Для общего состояния нужны простые ref или константы и прямые обработчики click. Сложные зависимости передайте вручную.')
  }
  if (/\$\w+|\bref\s*=/.test(root.loc.source)) return deny()
  const refs = new Map<string, string>()
  const props = new Map<string, string>()
  const functions = new Set<string>()
  const imports = new Set<string>()
  const vueRef = units.some(({ stmt }) => stmt.type === 'ImportDeclaration' && stmt.source.value === 'vue'
    && stmt.specifiers.some(s => s.type === 'ImportSpecifier' && s.imported.type === 'Identifier' && s.imported.name === 'ref' && s.local.name === 'ref'))
  const tokens = new Set(root.loc.source.match(/\w+/g))
  for (const { stmt, names, imported, code } of units) {
    if (imported) {
      if (names.some(name => tokens.has(name) || root.loc.source.includes('<' + name.replace(/[A-Z]/g, ch => '-' + ch.toLowerCase()).replace(/^-/, '')))) imports.add(code)
      continue
    }
    for (const name of names) {
      if (!tokens.has(name)) continue
      if (!/^[a-z]\w*$/.test(name) || ['playEmit', 'key', 'ref', 'constructor', 'prototype', 'class', 'style'].includes(name) || /^on[A-Z]/.test(name)) return deny()
      if (stmt.type === 'FunctionDeclaration') {
        functions.add(name)
        continue
      }
      if (stmt.type !== 'VariableDeclaration' || stmt.kind !== 'const') return deny()
      const binding = stmt.declarations.find(d => d.id.type === 'Identifier' && d.id.name === name)
      const init = binding?.init
      if (init?.type === 'ArrowFunctionExpression' || init?.type === 'FunctionExpression') {
        functions.add(name)
        continue
      }
      const isRef = vueRef && init?.type === 'CallExpression' && init.callee.type === 'Identifier' && init.callee.name === 'ref'
      const value = isRef && init.arguments.length === 1 ? init.arguments[0] : init
      const type = value?.type === 'BooleanLiteral' ? 'boolean' : value?.type === 'NumericLiteral' ? 'number' : value?.type === 'StringLiteral' ? 'string' : undefined
      if (!type || (isRef && init.typeParameters) || binding?.id.type !== 'Identifier' || binding.id.typeAnnotation) return deny()
      if (isRef) refs.set(name, type)
      else props.set(name, type)
    }
  }
  const events = new Map<string, boolean>()
  const patches: [number, number, string][] = []
  const nodes: Template['children'][number][] = [root]
  const check = (expression: string) => {
    if (/[=;()]|\+\+|--/.test(expression)) deny()
    if (expression.match(/\w+/g)?.some(name => functions.has(name))) deny()
  }
  for (const node of nodes) {
    if (node.type === 5) check(node.content.loc.source)
    if (node.type !== 1) continue
    nodes.push(...node.children)
    for (const p of node.props) {
      if (p.type !== 7) continue
      if (['slot', 'for'].includes(p.name) || (p.arg && (p.arg.type !== 4 || !p.arg.isStatic))) return deny()
      if (!p.exp) continue
      const { source, start, end } = p.exp.loc
      const method = /^([a-z]\w*)(\(\))?$/.exec(source.trim())
      if (p.name === 'on' && p.arg?.loc.source === 'click' && method && functions.has(method[1]!)) {
        if (!['button', 'B24Button', 'b24-button'].includes(node.tag)
          || units.some(u => u.names.some(n => /^(?:button|b24button)$/i.test(n)))
          || node.props.some(a => a.type === 6 ? a.name === 'is' : a.arg?.loc.source === 'is')) return deny()
        const name = method[1]!
        const payload = !method[2]
        if (events.has(name) && events.get(name) !== payload) return deny()
        events.set(name, payload)
        const replacement = 'playEmit(\'play-' + name + '\'' + (payload ? ', $event' : '') + ')'
        if (p.loc.source.includes('\'' + source + '\'')) return deny()
        patches.push([start.offset - root.loc.start.offset, end.offset - root.loc.start.offset, replacement])
      } else check(source)
    }
  }
  if (events.size !== functions.size || tokens.has('playEmit') || units.some(u => u.names.includes('playEmit'))) return deny()
  const bindings: string[] = []
  const lines = [...imports]
  for (const [name, type] of refs) {
    bindings.push('v-model:' + name + '="' + name + '"')
    lines.push('const ' + name + ' = defineModel<' + type + '>(\'' + name + '\', { required: true })')
  }
  if (props.size) {
    for (const name of props.keys()) bindings.push(':' + name + '="' + name + '"')
    lines.push('defineProps<{ ' + [...props].map(([name, type]) => name + ': ' + type).join(', ') + ' }>()')
  }
  if (events.size) {
    for (const [name, payload] of events) bindings.push('@play-' + name + '="' + name + (payload ? '' : '()') + '"')
    lines.push('const playEmit = defineEmits<{ ' + [...events].map(([name, payload]) =>
      '\'play-' + name + '\': ' + (payload ? '[event: MouseEvent]' : '[]')).join(', ') + ' }>()')
  }
  let content = root.loc.source
  for (const [a, b, text] of patches.sort(([a], [b]) => b - a)) content = content.slice(0, a) + text + content.slice(b)
  return { bindings: bindings.length ? ' ' + bindings.join(' ') : '', content, setup: lines.join('\n') }
}
