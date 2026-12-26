/// <reference types="vite/client" />

import type { SFCParseResult } from 'vue/compiler-sfc'
import { knownDependency } from './playDependencies'
import toolbar from './projects/ShortenSelection.vue.txt?raw'
import actions from './projects/ai-actions.ts?raw'

export const actionFiles: Record<string, string> = {
  'ShortenSelection.vue': toolbar,
  'ai-actions.ts': actions
}

const starter = `<script setup lang="ts">
import { ref } from 'vue'
const text = ref('<p>Сегодня мы обсудили новый проект и согласовали план следующей встречи.</p>')
</script>

<template>
  <B24Editor v-slot="{ editor }" v-model="text" content-type="html" class="w-full">
  </B24Editor>
</template>`

export function wantsEditorAction(text: string) {
  return /^(?:добавь|подключи|собери|создай|сделай)\s/i.test(text)
    && /сократи(?:ть)?\s+выделенн/i.test(text)
    && /toolbar|тулбар|панел|действи|редактор|кнопк/i.test(text)
    && !/\?|аудит|провер|разбор|опиши|объясни|без кнопк|не добавляй|не меняй|не создавай/i.test(text)
    && !/\b(?:api|https?)\b/i.test(text.replace(/без (?:вызова |обращения к )?api/gi, ''))
}

// Insert only constant source at compiler-reported offsets. Never copy prompt text into a file.
export function withEditorAction(parse: (code: string) => SFCParseResult, before: string, initial: boolean) {
  const source = initial ? starter : before
  const { descriptor, errors } = parse(source)
  const script = descriptor.scriptSetup
  const root = descriptor.template?.ast
  if (errors.length || source.length > 20000 || !root || !script || script.src || descriptor.script || descriptor.template?.lang
    || /ShortenSelection|ai-actions\./.test(source)) throw new Error('Нужен обычный App.vue с одним редактором и свободными именами файлов.')
  const nodes = [...root.children]
  const positions: number[] = []
  for (const node of nodes) {
    if (node.type !== 1) continue
    nodes.push(...node.children)
    if (node.tag !== 'B24Editor') continue
    const slot = node.props.find(p => p.type === 7 && p.name === 'slot')
    if (node.isSelfClosing || slot?.type !== 7 || slot.arg || !/^\{\s*editor\s*\}$/.test(slot.exp?.loc.source.trim() ?? '')
      || node.props.some(p => p.type === 7 && p.name === 'for')) throw new Error('Используйте B24Editor с v-slot="{ editor }".')
    positions.push(node.loc.end.offset - '</B24Editor>'.length)
  }
  if (positions.length !== 1 || source.slice(positions[0]!, positions[0]! + 12) !== '</B24Editor>') throw new Error('Откройте один пример B24Editor с панелью инструментов.')
  const edits = [
    { pos: positions[0]!, value: '  <ShortenSelection :editor="editor" />\n  ' },
    { pos: script.loc.start.offset, value: '\nimport ShortenSelection from \'./ShortenSelection.vue\'\n' }
  ]
  return edits.sort((a, b) => b.pos - a.pos).reduce((s, edit) => s.slice(0, edit.pos) + edit.value + s.slice(edit.pos), source)
}

export function companionState(files: Record<string, string>, installed: boolean) {
  if (files['App.vue'] === undefined) throw new Error('Откройте App.vue.')
  const siblings = Object.keys(files).filter(name => !['App.vue', 'tsconfig.json', 'import-map.json'].includes(name))
  for (const [name, content] of Object.entries(actionFiles)) {
    if (installed ? files[name] !== content : Object.hasOwn(files, name)) throw new Error('Файл занят или изменён вручную: ' + name)
  }
  const other = siblings.filter(name => !Object.hasOwn(actionFiles, name)).sort()
  if (other.length > 3 || other.some(name => !/^[a-zA-Z][\w-]*\.(?:ts|vue)$/.test(name))) throw new Error('Поддерживаются до трёх соседних файлов .vue и .ts без вложенных каталогов.')
  const snapshot = JSON.stringify(other.map(name => [name, files[name]]))
  if (snapshot.length + files['App.vue'].length > 32000) throw new Error('Сократите пример до 32 000 символов.')
  return snapshot
}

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

export type CompanionEdit = { name: string, before: string, after: string, snapshot: string }

// Never take a path from the model. Only the file explicitly named in the
// user's command may leave the editor. Sibling snapshots stay local.
export function companionRequest(text: string) {
  return /^в ([a-z][\w-]{0,63}\.vue)[:,]?\s+\S/iu.exec(text.trim())?.[1]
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

export function companionSnapshot(files: Record<string, string>, name: string, previous?: string) {
  if (name === 'App.vue' || !/^[a-zA-Z][\w-]{0,63}\.vue$/.test(name) || !Object.hasOwn(files, name)) {
    throw new Error('Выберите существующий соседний файл Vue.')
  }
  const before = files[name]!
  if (before.length > 20000) throw new Error('Сократите файл до 20 000 знаков.')
  return { before, name, snapshot: projectSnapshot(previous === undefined ? files : { ...files, [name]: previous }) }
}

export function checkCompanion(files: Record<string, string>, edit: CompanionEdit, undo: boolean) {
  const current = companionSnapshot(files, edit.name, undo ? edit.before : undefined)
  // Bound the reverse operation too, before anything is written.
  if (!undo) companionSnapshot({ ...files, [edit.name]: edit.after }, edit.name)
  if (current.before !== (undo ? edit.after : edit.before) || current.snapshot !== edit.snapshot) {
    throw new Error('Проект изменился. Ручные правки сохранены.')
  }
}
