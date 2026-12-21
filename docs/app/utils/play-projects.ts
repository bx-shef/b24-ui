/// <reference types="vite/client" />

import linkPopover from '../components/content/examples/editor/EditorLinkPopover.vue?raw'
import myButton from '../components/content/examples/theme/MyButton.vue?raw'
import { addVueImports } from './vue-imports'
import { isStandalone, encodeProject, type PlaygroundSite } from './playground'

// Only ship reviewed sources. A name or path from Markdown never resolves a file.
export function linkedExample(name: string, code: string, site: PlaygroundSite = {}) {
  let files: Record<string, string>
  if (name === 'editor-toolbar-custom-slot-example' && code.includes('from \'./EditorLinkPopover.vue\'')) {
    files = { 'EditorLinkPopover.vue': addVueImports(linkPopover) }
  } else if (name === 'theme-deep-example' && code.includes('from \'./MyButton.vue\'')) {
    files = { 'MyButton.vue': myButton }
  } else if (name === 'table-fetch-example') {
    const start = code.indexOf('const { data, status } = useLazyFetch<User[]>(')
    const end = code.indexOf('const columns: TableColumn<User>[]')
    if (start < 0 || end <= start) return null
    code = code.slice(0, start) + 'import { data, status } from \'./rows.ts\'\n\n' + code.slice(end)
    files = {
      'rows.ts': `// Локальные данные для Play. Пример в документации загружает пользователей через Nuxt.
export const status: string = 'success'
export const data = [
  { id: 1, name: 'Анна', username: 'anna', email: 'anna@example.test', avatar: { alt: 'Анна' }, company: { name: 'Север' } },
  { id: 2, name: 'Иван', username: 'ivan', email: 'ivan@example.test', avatar: { alt: 'Иван' }, company: { name: 'Юг' } }
]`
    }
  } else {
    return null
  }
  const main = addVueImports(code)
  const imports = Object.keys(files)
  if (!Object.values(files).every(isStandalone) || !isStandalone(imports.reduce((source, file) => source.replace('from \'./' + file + '\'', ''), main))) return null
  const project = { 'App.vue': main, ...files }
  if (new TextEncoder().encode(JSON.stringify(project)).length > 32000) return null
  return encodeProject(project, site)
}
