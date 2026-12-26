import { sharedBlock } from './sharedBlock'
import { babelParse, parse } from 'vue/compiler-sfc'
import { fileChanges, requireFree } from './projectOperations'

type Files = Record<string, string>
type Block = { kind: 'block', name: string, tag: string, index: number }
type Data = { kind: 'data', name: string, from?: string, value: string, list?: string }

export function refactorRequest(text: string): Block | Data | false | undefined {
  const block = /^(?:выдели|вынеси|перенеси)\s+(?:блок\s+)?([a-z][\w-]*)(?:\s+№?(\d+))?\s+в\s+(?:компонент\s+)?([A-Z][a-z0-9]*\.vue)\.?$/iu.exec(text)
  if (block) return { kind: 'block', name: block[3]!, tag: block[1]!, index: Number(block[2] ?? 1) }
  const data = /^в\s+([\w-]+\.ts)[:,]?\s+(\S.*)$/iu.exec(text)
  if (!data) return
  const replace = /^замени\s+[«"]([^«»"]+)[»"]\s+на\s+[«"]([^«»"]+)[»"]\.?$/iu.exec(data[2]!)
  if (replace) return { kind: 'data', name: data[1]!, from: replace[1], value: replace[2]! }
  const add = /^добавь\s+в\s+(\w+)\s+(\{.+\})$/iu.exec(data[2]!)
  return add ? { kind: 'data', name: data[1]!, list: add[1], value: add[2]! } : false
}

function editData(files: Files, task: Data) {
  const source = files[task.name]
  if (!Object.hasOwn(files, task.name) || !source || !task.name.endsWith('.ts')) throw new Error('Выберите файл данных .ts.')
  const { program } = babelParse(source, { sourceType: 'module', plugins: ['typescript'] })
  const ranges: [number, number, string][] = []
  for (const statement of program.body) {
    const decl = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement
    if (decl?.type !== 'VariableDeclaration' && decl?.type !== 'FunctionDeclaration') continue
    const items = decl.type === 'VariableDeclaration'
      ? decl.declarations.map(d => ({ id: d.id, value: d.init }))
      : decl.id?.name === 'createPlayData' && decl.body.body[0]?.type === 'ReturnStatement' ? [{ id: decl.id, value: decl.body.body[0].argument }] : []
    for (const { id, value: initial } of items) {
      const value = initial?.type === 'TSAsExpression' && initial.typeAnnotation.type === 'TSTypeReference'
        && initial.typeAnnotation.typeName.type === 'Identifier' && initial.typeAnnotation.typeName.name === 'const'
        ? initial.expression
        : initial
      if (id.type !== 'Identifier' || !value) continue
      if (id.typeAnnotation || (decl.type === 'FunctionDeclaration' && decl.returnType)) continue
      if (task.list && id.name === task.list && value.type === 'ArrayExpression') {
        const row = JSON.parse(task.value)
        if (!row || Array.isArray(row) || !Object.keys(row).length || Object.entries(row).some(([k, v]) =>
          !/^[a-z]\w*$/i.test(k) || ['constructor', 'prototype'].includes(k) || !['string', 'number', 'boolean'].includes(typeof v)
          || (typeof v === 'number' && !Number.isFinite(v)))) throw new Error('Нужен JSON-объект с простыми полями.')
        const fields = Object.keys(row).sort()
        const compatible = value.elements.every(el => el?.type === 'ObjectExpression' && el.properties.length === fields.length
          && fields.every(key => el.properties.some(p => p.type === 'ObjectProperty' && !p.computed
            && (p.key.type === 'Identifier' ? p.key.name : p.key.type === 'StringLiteral' ? p.key.value : undefined) === key
            && (p.value.type === 'UnaryExpression' && p.value.operator === '-' && p.value.argument.type === 'NumericLiteral'
              ? 'NumericLiteral'
              : p.value.type) === ({ string: 'StringLiteral', number: 'NumericLiteral', boolean: 'BooleanLiteral' } as Record<string, string>)[typeof row[key]])))
        if (!compatible) throw new Error('Проверьте имена и типы полей по образцу первой строки.')
        const pos = value.elements.at(-1)?.end ?? value.start! + 1
        ranges.push([pos, pos, (value.elements.length ? ', ' : '') + JSON.stringify(row)])
      }
      if (!task.from) continue
      const visit = (node: typeof value, depth: number) => {
        if (depth > 32) return
        if (node.type === 'StringLiteral' && node.value === task.from) ranges.push([node.start!, node.end!, JSON.stringify(task.value)])
        if (node.type === 'ArrayExpression') for (const el of node.elements) {
          if (el && el.type !== 'SpreadElement') visit(el, depth + 1)
        }
        if (node.type === 'ObjectExpression') for (const prop of node.properties) {
          if (prop.type === 'ObjectProperty' && !prop.computed && (prop.value.type === 'ArrayExpression' || prop.value.type === 'ObjectExpression' || prop.value.type === 'StringLiteral')) visit(prop.value, depth + 1)
        }
      }
      visit(value, 0)
    }
  }
  if (ranges.length !== 1) throw new Error('Укажите одно уникальное значение или массив в файле данных.')
  const [start, end, insert] = ranges[0]!
  return fileChanges(files, { ...files, [task.name]: source.slice(0, start) + insert + source.slice(end) })
}

function extractBlock(files: Files, task: Block) {
  requireFree(files, task.name)
  const app = files['App.vue']!
  const { descriptor: d, errors } = parse(app)
  const tpl = d.template
  const script = d.scriptSetup
  const name = task.name.slice(0, -4)
  const deny = (): never => {
    throw new Error('Нужен блок без scoped-стилей и внешних переменных слота или цикла.')
  }
  if (errors.length || !tpl?.ast || d.script || d.styles.some(s => s.scoped || s.module) || d.cssVars.length
    || /&(?:#|[a-z]+;)|\\u/i.test(tpl.content) || /\bv[A-Z]/.test(script?.content ?? '')
    || !/^[A-Z][A-Za-z0-9]*$/.test(name) || app.includes(name) || /define(?:Props|Model|Emits|Slots|Options|Expose)\b|\\u[\d{]|[$\p{L}_]\p{M}/u.test(script?.content ?? '')) return deny()
  const queue = tpl.ast.children.map(node => ({ node, scoped: false }))
  let count = 0
  while (queue.length) {
    const { node, scoped } = queue.shift()!
    if (node.type !== 1) continue
    const boundary = node.props.some(p => p.type === 7 && ['for', 'slot', 'if', 'else-if', 'else'].includes(p.name))
    queue.unshift(...node.children.map(child => ({ node: child, scoped: scoped || boundary || node.tagType === 1 })))
    if (node.tag !== task.tag || ++count !== task.index) continue
    const { source, start, end } = node.loc
    if (scoped || boundary || node.tag === 'template' || /<slot\b|\bref\s*=|\$attrs|\$slots/.test(source)) return deny()
    const setup = script?.content ?? ''
    const body = babelParse(setup, { sourceType: 'module', plugins: ['typescript'] }).program.body
    const units = body.map((stmt) => {
      const ids = stmt.type === 'ImportDeclaration'
        ? stmt.specifiers.map(s => s.local)
        : stmt.type === 'VariableDeclaration'
          ? stmt.declarations.map(s => s.id)
          : ['FunctionDeclaration', 'TSInterfaceDeclaration', 'TSTypeAliasDeclaration'].includes(stmt.type) && 'id' in stmt ? [stmt.id] : []
      if (stmt.type !== 'ImportDeclaration' && !ids.length) return deny()
      const names = ids.map((id) => {
        if (id?.type !== 'Identifier' || !/^[a-z_]\w*$/i.test(id.name)) return deny()
        return id.name
      })
      return { names, code: setup.slice(stmt.start!, stmt.end!), stmt, imported: stmt.type === 'ImportDeclaration' }
    })
    // Over-approximate references, including strings and comments. Ambiguous
    // ownership must never duplicate mutable state across two instances.
    function dependencies(text: string) {
      const found = new Set<typeof units[number]>()
      for (let i = 0; i <= units.length; i++) {
        const size = found.size
        const tokens = new Set(text.match(/\w+/g))
        for (const u of units) {
          if (found.has(u) || !u.names.some(n => tokens.has(n) || (/^[A-Z]/.test(n) && text.includes('<' + n.replace(/[A-Z]/g, c => '-' + c.toLowerCase()).slice(1))))) continue
          found.add(u)
          if (!u.imported) text += '\n' + u.code
        }
        if (size === found.size) break
      }
      return found
    }
    const moved = dependencies(source)
    const outside = app.slice(tpl.loc.start.offset, start.offset) + app.slice(end.offset, tpl.loc.end.offset)
    const kept = dependencies([outside, ...units.filter(u => !moved.has(u) && !u.imported).map(u => u.code)].join('\n'))
    const shared = units.some(u => !u.imported && moved.has(u) && kept.has(u)) ? sharedBlock(node, units) : undefined
    const changes: [number, number, string][] = [[start.offset, end.offset, '<' + name + (shared?.bindings ?? '') + ' />']]
    const link = '\nimport ' + name + ' from \'./' + task.name + '\'\n'
    if (script) {
      let rest = setup
      for (const u of units.slice().reverse()) {
        if (!shared && moved.has(u) && !kept.has(u)) rest = rest.slice(0, u.stmt.start!) + rest.slice(u.stmt.end!)
      }
      changes.push([script.loc.start.offset, script.loc.end.offset, link + rest])
    } else changes.push([0, 0, '<script setup>' + link + '</script>\n'])
    let parent = app
    for (const [a, b, insert] of changes.sort(([a], [b]) => b - a)) parent = parent.slice(0, a) + insert + parent.slice(b)
    const childSetup = shared?.setup ?? units.filter(u => moved.has(u)).map(u => u.code).join('\n')
    const child = '<script setup' + (shared || script?.lang === 'ts' ? ' lang="ts"' : '') + '>\n' + childSetup + '\n</script>\n<template>\n  ' + (shared?.content ?? source) + '\n</template>\n'
    return fileChanges(files, { ...files, 'App.vue': parent, [task.name]: child })
  }
  throw new Error('Блок не найден. Укажите тег и номер, начиная с 1.')
}

export function refactor(files: Files, task: Data | Block) {
  return task.kind === 'data' ? editData(files, task) : extractBlock(files, task)
}
