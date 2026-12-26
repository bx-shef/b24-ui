import { type Batch, checkedSnapshot } from './playBatch'
import { checkProject } from './playProject'

type Compiler = Parameters<typeof checkProject>[0]
type Files = Record<string, string>

export function extractionRequest(text: string) {
  const request = text.trim().replace(/^пожалуйста,?\s+/iu, '')
  if (!/(?:^|\s)(?:вынеси|выдели|перенеси|раздели)\s/iu.test(request)
    || !/\.(?:vue|ts)\b|файл|данные\s+в\s+отдельн/i.test(request)) return
  const match = /^(?:вынеси|выдели|перенеси)\s+(?:экран|интерфейс|пример|App\.vue)\s+в\s+([A-Z][a-z0-9]{1,48}\.vue)\s*(?:,\s*)?(?:а |и )?данные\s+([a-z]\w{0,49})\s+в\s+([a-z][\w-]{0,48}\.ts)\.?$/iu.exec(request)
  if (!match || !/^[A-Z][A-Za-z0-9]+\.vue$/.test(match[1]!) || !/^[a-z]\w*$/i.test(match[2]!) || !/^[a-zA-Z][\w-]*\.ts$/.test(match[3]!)) return false
  return { screen: match[1]!, variable: match[2]!, module: match[3]! }
}
export type Extraction = Exclude<ReturnType<typeof extractionRequest>, false | undefined>

export function extractProject(compiler: Compiler, files: Files, task: Extraction): Batch {
  const original = checkedSnapshot(files)
  const before = files['App.vue']!
  const { screen, variable, module } = task
  if (Object.keys(files).some(name => [screen.toLowerCase(), module.toLowerCase()].includes(name.toLowerCase()))) throw new Error('Выберите свободные имена файлов.')
  const { descriptor, errors } = compiler.parse(before)
  const script = descriptor.scriptSetup
  if (errors.length || !script || !descriptor.template || descriptor.script || script.src || descriptor.template.src
    || (script.lang && script.lang !== 'ts' && script.lang !== 'js') || /createPlayData|define(?:Props|Emits|Slots|Expose|Model|Options)\b|<App\b/i.test(before)) {
    throw new Error('Нужен самостоятельный экран с template и script setup без внешних параметров.')
  }
  const body = compiler.babelParse(script.content, { sourceType: 'module', plugins: ['typescript'] }).program.body
  const literal = body.flatMap(statement => statement.type === 'VariableDeclaration' && statement.kind === 'const'
    ? statement.declarations.filter(d => d.id.type === 'Identifier' && d.id.name === variable)
    : [])
  const declaration = literal[0]
  const init = declaration?.init
  if ((declaration?.id.type === 'Identifier' && declaration.id.typeAnnotation)
    || (init?.type === 'CallExpression' && (init.typeParameters || ('typeArguments' in init && init.typeArguments)))) {
    throw new Error('Для переноса данных с явным типом нужна ручная проверка TypeScript.')
  }
  const data = init?.type === 'CallExpression' && init.callee.type === 'Identifier' && ['ref', 'reactive'].includes(init.callee.name) && init.arguments.length === 1
    ? init.arguments[0]
    : init
  if (literal.length !== 1 || !data || (data.type !== 'ArrayExpression' && data.type !== 'ObjectExpression') || data.start == null || data.end == null) {
    throw new Error('Укажите имя const с массивом или объектом данных. Поддерживаются также ref и reactive.')
  }
  // No calls, references, computed properties or spreads can move to a different scope.
  JSON.stringify(data, (_key, node) => {
    if (node?.type && !['ArrayExpression', 'ObjectExpression', 'ObjectProperty', 'Identifier', 'StringLiteral', 'BooleanLiteral', 'NumericLiteral', 'NullLiteral'].includes(node.type)) {
      throw new Error('В данных допустимы только простые значения без вызовов и выражений.')
    }
    if ((node?.type === 'ObjectProperty' && (node.computed || node.shorthand || node.value.type === 'Identifier'))
      || (node?.type === 'ArrayExpression' && node.elements.some((item: { type: string } | null) => item?.type === 'Identifier'))) {
      throw new Error('Ссылки на переменные оставьте в исходном компоненте.')
    }
    return node
  })
  const offset = script.loc.start.offset
  const source = script.content.slice(data.start, data.end)
  // A fresh value per component instance, including for mutable arrays in ref().
  const factory = 'export function createPlayData() {\n  return (' + source + ')\n}\n'
  const component = before.slice(0, offset) + '\nimport { createPlayData } from \'./' + module + '\'\n'
    + script.content.slice(0, data.start) + 'createPlayData()' + before.slice(offset + data.end)
  const after = '<script setup>\nimport PlayScreen from \'./' + screen + '\'\n</script>\n\n<template>\n  <PlayScreen />\n</template>\n'
  const next = { ...files, 'App.vue': after, [screen]: component, [module]: factory }
  const updated = checkedSnapshot(next)
  checkProject(compiler, next)
  return {
    original, updated,
    edits: [
      { name: 'App.vue', query: 'Подключить экран', before, after },
      { name: screen, query: 'Создать компонент', before: '', after: component, create: true },
      { name: module, query: 'Создать данные', before: '', after: factory, create: true }
    ]
  }
}
