/// <reference types="vite/client" />
import { knownDependency } from './playDependencies'

// Vue and Babel expose different node shapes. Walk their children without
// serializing source locations and comments on every keystroke.
function visit(root: object, check: (node: any) => void) {
  const pending = [root]
  const visited = new Set<object>()
  while (pending.length) {
    const node = pending.pop()!
    if (visited.has(node)) continue
    visited.add(node)
    check(node)
    for (const [key, child] of Object.entries(node)) {
      if (key !== 'loc' && child && typeof child === 'object') pending.push(child)
    }
  }
}

// Bound the dependency graph touched by this action. The REPL itself runs user code.
export function checkProject(compiler: Pick<typeof import('vue/compiler-sfc'), 'parse' | 'babelParse'>, project: Record<string, string>, allowLocal = true) {
  const deny = () => {
    throw new Error('Проект содержит неподдерживаемый импорт или внешний блок.')
  }
  if (new TextEncoder().encode(JSON.stringify(project)).length > 32000) throw new Error('Размер проекта превышает 32 000 байт.')
  for (const [name, source] of Object.entries(project)) {
    let scripts = [source]
    if (name.endsWith('.vue')) {
      const { descriptor: d, errors } = compiler.parse(source)
      if (errors.length || d.customBlocks.length || [d.script, d.scriptSetup, d.template, ...d.styles].some(block => block && Object.hasOwn(block.attrs, 'src'))
        || d.styles.some(style => /@import/i.test(style.content))
        || (d.template && ((d.template.lang && d.template.lang !== 'html') || !d.template.ast))) deny()
      scripts = [d.script, d.scriptSetup].flatMap(block => block ? [block.content] : [])
      scripts.push(...d.cssVars.filter(expression => /\bimport\b/.test(expression)))
      // Check decoded expressions, not prose or code samples in plain text.
      if (d.template?.ast) {
        visit(d.template.ast.children, (node) => {
          // Vue can turn relative asset attributes into implicit ES imports.
          if (node.type === 1 && ['img', 'source', 'video', 'image', 'use'].includes(node.tag)) {
            for (const prop of node.props) {
              if (prop.type !== 6 || !['src', 'poster', 'srcset', 'href', 'xlink:href'].includes(prop.name)) continue
              if (/(?:^|,)\s*[.@~]/.test(prop.value?.content ?? '')) deny()
            }
          }
          if (node?.type === 4 && !node.isStatic && /\bimport\b/.test(node.content)) scripts.push(node.content)
        })
      }
    }
    for (const script of scripts) {
      const ast = compiler.babelParse(script, { sourceType: 'module', plugins: ['typescript'] })
      visit(ast.program, (node) => {
        if (node?.type === 'Import' || node?.type === 'ImportExpression' || node?.type === 'TSImportEqualsDeclaration' || node?.type === 'TSImportType') deny()
        if (['ImportDeclaration', 'ExportNamedDeclaration', 'ExportAllDeclaration'].includes(node?.type) && node.source) {
          const path = node.source.value as string
          const typeOnly = node.importKind === 'type' || node.exportKind === 'type'
          if (!knownDependency(path, typeOnly)
            && !(allowLocal && path.startsWith('./') && Object.hasOwn(project, path.slice(2)))) deny()
        }
      })
    }
  }
}

export function checkImportMap(map: { imports?: Record<string, string>, scopes?: object }, builtin: Record<string, string>) {
  if (Object.keys(map.scopes ?? {}).length || Object.keys(map).some(key => !['imports', 'scopes'].includes(key))
    || Object.entries(map.imports ?? {}).some(([key, url]) => !Object.hasOwn(builtin, key) || builtin[key] !== url)) {
    throw new Error('Для действия нужен проект со стандартной картой импортов.')
  }
}

export function projectSnapshot(files: Record<string, string>) {
  const names = Object.keys(files).sort()
  if (names.length > 8 || names.some(name => !/^[a-zA-Z][\w-]{0,63}\.(?:vue|ts)$/.test(name))) {
    throw new Error('Поддерживаются только локальные файлы Vue и TypeScript.')
  }
  const snapshot = JSON.stringify(names.map(name => [name, files[name]]))
  if (new TextEncoder().encode(snapshot).length > 32000) throw new Error('Сократите проект до 32 000 байт.')
  return snapshot
}
