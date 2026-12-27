import { stateType } from './sharedBlock'
import { babelParse, parse } from 'vue/compiler-sfc'
import { checkedSnapshot } from './playBatch'

type Files = Record<string, string>
type Compile = (source: string, name?: string) => Promise<string>
type Statement = ReturnType<typeof babelParse>['program']['body'][number]
type Expression = NonNullable<Extract<Statement, { type: 'VariableDeclaration' }>['declarations'][number]['init']>

function deny(): never {
  throw new Error('Не запускал действие. Нужны App.vue, результат в p, дочерний компонент с одной или двумя B24Button и простые локальные данные.')
}

function literal(node: Expression, depth = 0): boolean {
  if (node.type === 'UnaryExpression' && node.operator === '-' && node.argument.type === 'NumericLiteral') return true
  if (depth > 16) return false
  if (node.type === 'ArrayExpression') return node.elements.every(el => el && el.type !== 'SpreadElement' && literal(el, depth + 1))
  if (node.type === 'ObjectExpression') return node.properties.every(p => p.type === 'ObjectProperty' && !p.computed && !p.shorthand
    && (p.key.type === 'StringLiteral' || p.key.type === 'Identifier') && !['constructor', 'prototype', '__proto__'].includes(p.key.type === 'Identifier' ? p.key.name : p.key.value)
    && literal(p.value as Expression, depth + 1))
  return ['StringLiteral', 'BooleanLiteral', 'NumericLiteral', 'NullLiteral'].includes(node.type)
}

const statements = (source: string) => babelParse(source, { sourceType: 'module', plugins: ['typescript'] }).program.body
function dataOnly(source: string) {
  for (const s of statements(source)) {
    if (s.type === 'ExportNamedDeclaration' && s.declaration?.type === 'FunctionDeclaration') {
      const fn = s.declaration
      const ret = fn.body.body[0]
      if (fn.id?.name !== 'createPlayData' || fn.params.length || fn.async || fn.generator || fn.body.body.length !== 1
        || ret?.type !== 'ReturnStatement' || !ret.argument || !literal(ret.argument)) return deny()
      continue
    }
    if (s.type !== 'ExportNamedDeclaration' || s.declaration?.type !== 'VariableDeclaration' || s.declaration.kind !== 'const') return deny()
    for (const d of s.declaration.declarations) {
      if (d.id.type !== 'Identifier' || d.id.typeAnnotation || !d.init) return deny()
      const value = d.init.type === 'TSAsExpression' && d.init.typeAnnotation.type === 'TSTypeReference'
        && d.init.typeAnnotation.typeName.type === 'Identifier' && d.init.typeAnnotation.typeName.name === 'const'
        ? d.init.expression
        : d.init
      if (!literal(value)) return deny()
    }
  }
}

// Enumerate only own scalar leaves. Array length, prototypes, and absent keys
// are never valid targets for writes in an isolated action check.
function fields(value: Expression, path: string, targets: Map<string, string>) {
  if (value.type === 'ObjectExpression') {
    for (const prop of value.properties) {
      if (prop.type !== 'ObjectProperty' || prop.key.type !== 'Identifier') return deny()
      fields(prop.value as Expression, path + '.' + prop.key.name, targets)
    }
  } else if (value.type === 'ArrayExpression') {
    value.elements.forEach((item, index) => {
      if (item && item.type !== 'SpreadElement') fields(item, path + '[' + index + ']', targets)
    })
  } else {
    targets.set(path, stateType(value) ?? deny())
  }
}

// A small, closed language for replay. Validate all files, not just the
// displayed label. Never put an arbitrary user module into the test frame.
export function replayFiles(input: Files, label: string, second?: string) {
  if (second !== undefined && (!second || second === label)) return deny()
  checkedSnapshot(input)
  const files = { ...input }
  const children = Object.keys(files).filter(name => name !== 'App.vue' && name.endsWith('.vue'))
  if (children.length !== 1) return deny()
  const child = children[0]!
  let childTag = ''
  let output = 0
  const labels = new Set<string>()
  const states = new Map<string, string>()
  let mounted = 0
  const bindings = new Set<string>()
  for (const name of [child, 'App.vue', ...Object.keys(files).filter(n => n.endsWith('.ts'))]) {
    const source = files[name]!
    if (name.endsWith('.ts')) {
      dataOnly(source)
      continue
    }
    const parent = name === 'App.vue'
    const { descriptor: d, errors } = parse(source)
    const script = d.scriptSetup
    if (errors.length || !d.template?.ast || d.template.src || d.template.lang || d.script || d.customBlocks.length || d.styles.length
      || (script && Object.keys(script.attrs).some(k => !['setup', 'lang'].includes(k))) || (script?.lang && !['ts', 'js'].includes(script.lang))) return deny()
    states.clear()
    const setup = script?.content ?? ''
    // Check declarations first so a handler can precede its state.
    const program = statements(setup)
    for (const statement of [...program.filter(s => s.type !== 'FunctionDeclaration'), ...program.filter(s => s.type === 'FunctionDeclaration')]) {
      const line = setup.slice(statement.start!, statement.end!).replace(/;$/, '')
      if (statement.type === 'ImportDeclaration') {
        const path = statement.source.value
        if (parent && path === './' + child && statement.specifiers.length === 1 && statement.specifiers[0]?.type === 'ImportDefaultSpecifier') {
          childTag = statement.specifiers[0].local.name
          if (!/^[A-Z]\w*$/.test(childTag) || childTag === 'B24Button') return deny()
          continue
        }
        if (path === 'vue' && /^import\s*\{\s*(?:ref|reactive|ref\s*,\s*reactive|reactive\s*,\s*ref)\s*(?:,\s*)?\}\s*from\s*['"]vue['"]$/.test(line)) continue
        if (/^\.\/[\w-]+\.ts$/.test(path) && Object.hasOwn(files, path.slice(2)) && statement.specifiers.every(s => s.type === 'ImportSpecifier')) continue
        return deny()
      }
      if (statement.type === 'VariableDeclaration' && statement.kind === 'const' && statement.declarations.length === 1) {
        const d = statement.declarations[0]!
        const call = d.init
        if (d.id.type === 'Identifier' && !d.id.typeAnnotation && call?.type === 'CallExpression' && call.callee.type === 'Identifier'
          && ['ref', 'reactive'].includes(call.callee.name) && call.arguments.length === 1 && !call.typeParameters) {
          const value = call.arguments[0]!
          if (value.type !== 'SpreadElement' && value.type !== 'ArgumentPlaceholder'
            && (call.callee.name === 'ref' || value.type === 'ObjectExpression' || value.type === 'ArrayExpression') && stateType(value)) {
            fields(value, d.id.name + (call.callee.name === 'ref' ? '.value' : ''), states)
            continue
          }
        }
      }
      const update = /^function [a-z]\w*\(\)\s*\{\s*([a-z]\w*(?:\.[a-z]\w*|\[\d{1,3}\]){1,7})(\+\+|--| = (?:true|false|-?\d+(?:\.\d+)?|'[^'\\]*'|"[^"\\]*"));?\s*\}$/.exec(line)
      if (update) {
        const type = states.get(update[1]!)
        const operation = update[2]!
        if (type === 'number' && /^(?:\+\+|--| = -?\d+(?:\.\d+)?)$/.test(operation)) continue
        if (type === 'boolean' && /^ = (?:true|false)$/.test(operation)) continue
        if (type === 'string' && /^ = ['"]/.test(operation)) continue
      }
      if (/^const [a-z]\w* = (?:ref\()?(?:true|false|\d+|'[^'\\]*'|"[^"\\]*")\)?$/.test(line)) continue
      if (/^const [a-z]\w* = (?:createPlayData\(\)|(?:reactive|ref)\(createPlayData\(\)\))$/.test(line)) continue
      if (!parent) {
        const model = /^const ([a-z]\w*) = defineModel<(boolean|string|number)>\('\1', \{ required: true \}\)$/.exec(line)
        if (model) {
          states.set(model[1] + '.value', model[2]!)
          bindings.add('model:' + model[1])
          continue
        }
        if (/^defineProps<\{ [\w:, [\]{}]+ \}>\(\)$/.test(line) && statement.type === 'ExpressionStatement' && statement.expression.type === 'CallExpression') {
          const type = statement.expression.typeParameters?.params[0]
          if (type?.type !== 'TSTypeLiteral') return deny()
          for (const member of type.members) {
            if (member.type !== 'TSPropertySignature' || member.computed || member.key.type !== 'Identifier') return deny()
            bindings.add('bind:' + member.key.name)
          }
          continue
        }
        if (/^const playEmit = defineEmits<\{ 'play-[a-z]\w*': \[(?:event: MouseEvent)?\](?:, 'play-[a-z]\w*': \[(?:event: MouseEvent)?\])* \}>\(\)$/.test(line)) continue
      }
      return deny()
    }
    const nodes = [...d.template.ast.children]
    for (const node of nodes) {
      if (node.type === 2 || node.type === 3) continue
      if (node.type === 5) {
        if (!/^[a-z]\w*(?:\[\d{1,3}\]|\.[a-z]\w*){0,6}$/.test(node.content.loc.source.trim())) return deny()
        continue
      }
      if (node.type !== 1) return deny()
      nodes.push(...node.children)
      const button = !parent && node.tag === 'B24Button'
      const component = parent && node.tag === childTag
      if (component) mounted++
      if (node.tag === 'p') output++
      else if (!component && !button && !['main', 'div', 'section', 'span', 'h2'].includes(node.tag)) return deny()
      if (button) {
        const caption = node.props.find(p => p.type === 6 && p.name === 'label')
        const text = caption?.type === 6 && caption.value?.content
        if (!text || labels.has(text) || (text !== label && text !== second)) return deny()
        labels.add(text)
      }
      for (const prop of node.props) {
        if (prop.type === 6 && (prop.name === 'class' || prop.name === 'role' || (button && prop.name === 'label'))) continue
        if (prop.type !== 7 || prop.modifiers.length || prop.exp?.type !== 4 || prop.exp.loc.source !== prop.exp.content) return deny()
        const arg = prop.arg?.type === 4 && prop.arg.isStatic && prop.arg.content
        const exp = prop.exp.content.trim()
        if (prop.name === 'if' && !prop.arg && /^!?[a-z]\w*$/.test(exp)) continue
        if (component && arg && /^[a-z]\w*$/.test(arg) && !/^(?:on.*|innerHTML|outerHTML|key|is|ref|constructor|prototype|class|style|textContent)$/i.test(arg) && bindings.has(prop.name + ':' + arg) && exp === arg) continue
        if (component && prop.name === 'on' && arg && /^play-[a-z]\w*$/.test(arg) && (exp === arg.slice(5) || exp === arg.slice(5) + '()')) continue
        if (button && prop.name === 'bind' && arg === 'disabled' && /^!?[a-z]\w*$/.test(exp)) continue
        if (button && prop.name === 'on' && arg === 'click' && (/^playEmit\('play-[a-z]\w*'(?:, \$event)?\)$/.test(exp)
          || /^[a-z]\w*(?:\(\)|\+\+|--| = (?:true|false|\d+|'[^'\\]*'))?$/.test(exp))) continue
        return deny()
      }
    }
  }
  if (mounted !== 1 || output !== 1 || !labels.has(label) || (second && !labels.has(second))) return deny()
  return files
}

// Inline only pre-validated imports from the flat snapshot. Data URLs have
// no relative base and cannot consult the live editor's import map.
export async function compileReplayFiles(files: Files, compile: Compile) {
  const imports = new Map<string, string>()
  const names = Object.keys(files).sort((a, b) => Number(a.endsWith('.vue')) - Number(b.endsWith('.vue')))
  for (const name of [...names.filter(n => n !== 'App.vue'), 'App.vue']) {
    let js = await compile(files[name]!, name)
    for (const statement of statements(js).reverse()) {
      if (statement.type !== 'ImportDeclaration' || statement.source.value === 'vue') continue
      const path = statement.source
      const url = imports.get(path.value)
      if (!url) return deny()
      js = js.slice(0, path.start!) + JSON.stringify(url) + js.slice(path.end!)
    }
    if (js.length > 400000) return deny()
    if (name === 'App.vue') return js
    imports.set('./' + name, 'data:text/javascript;charset=utf-8,' + encodeURIComponent(js))
  }
  return deny()
}
