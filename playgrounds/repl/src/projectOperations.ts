import { babelParse, parse } from 'vue/compiler-sfc'
import { type Batch, checkedSnapshot } from './playBatch'
import { checkProject } from './playProject'

type Files = Record<string, string>
export type Operation
  = | { kind: 'create', name: string, source?: string }
    | { kind: 'remove', name: string }
    | { kind: 'rename', name: string, to: string }

function imports(filename: string, code: string, target: string) {
  const ranges: [number, number][] = []
  const scan = (source: string, offset: number) => {
    const { program } = babelParse(source, { sourceType: 'module', plugins: ['typescript'] })
    for (const statement of program.body) {
      if (statement.type !== 'ImportDeclaration' && statement.type !== 'ExportNamedDeclaration' && statement.type !== 'ExportAllDeclaration') continue
      const path = statement.source
      if (path?.value === './' + target && path.start != null && path.end != null) {
        ranges.push([offset + path.start, offset + path.end])
      }
    }
  }
  if (filename.endsWith('.vue')) {
    const { descriptor } = parse(code)
    for (const block of [descriptor.script, descriptor.scriptSetup]) {
      if (block) scan(block.content, block.loc.start.offset)
    }
  } else scan(code, 0)
  return ranges.sort(([a], [b]) => b - a)
}

export function fileChanges(files: Files, next: Files): Batch {
  const original = checkedSnapshot(files)
  const updated = checkedSnapshot(next)
  checkProject({ parse, babelParse }, next)
  const edits: Batch['edits'] = []
  for (const name of new Set([...Object.keys(files), ...Object.keys(next)])) {
    if (files[name] === next[name]) continue
    const create = !Object.hasOwn(files, name)
    const remove = !Object.hasOwn(next, name)
    edits.push({ name, create, remove, before: files[name] ?? '', after: next[name] ?? '',
      query: create ? 'Создать файл' : remove ? 'Удалить файл' : 'Изменить файл' })
  }
  if (!edits.length) throw new Error('В проекте нет изменений.')
  return { original, updated, edits }
}

export function requireFree(files: Files, name: string) {
  if (!/^[a-zA-Z][\w-]{0,63}\.(?:vue|ts)$/.test(name)) throw new Error('Укажите имя с расширением .vue или .ts без пути. Начните с латинской буквы.')
  if (Object.keys(files).some(key => key.toLowerCase() === name.toLowerCase())) throw new Error('Это имя уже занято.')
  checkedSnapshot({ ...files, [name]: '' })
}

export function planFiles(files: Files, action: Operation) {
  const next = { ...files }
  const name = action.name
  if (action.kind === 'create') {
    requireFree(files, name)
    next[name] = action.source ?? (name.endsWith('.ts') ? 'export const items = []\n' : '<template>\n  <div />\n</template>\n')
  } else {
    if (name === 'App.vue' || !Object.hasOwn(files, name)) throw new Error('Выберите существующий файл, кроме App.vue.')
    if (action.kind === 'rename') {
      if (name === action.to) throw new Error('Выберите другое имя файла.')
      const remaining = { ...files }
      Reflect.deleteProperty(remaining, name)
      requireFree(remaining, action.to)
      if (name.split('.')[1] !== action.to.split('.')[1]) throw new Error('Сохраните расширение файла.')
    }
    for (const [file, code] of Object.entries(files)) {
      if (file === name && action.kind === 'remove') continue
      for (const [start, end] of imports(file, code, name)) {
        if (action.kind === 'remove') throw new Error('Сначала удалите импорт из ' + file + '.')
        const current = next[file]!
        next[file] = current.slice(0, start) + '\'./' + action.to + '\'' + current.slice(end)
      }
    }
    if (action.kind === 'rename') next[action.to] = next[name]!
    Reflect.deleteProperty(next, name)
  }
  return fileChanges(files, next)
}
