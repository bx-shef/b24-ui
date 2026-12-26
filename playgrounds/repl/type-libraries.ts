import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

// Read only build dependencies. No project path ever reaches the build host.
export function typeLibraries() {
  const require = createRequire(import.meta.url)
  const vue = createRequire(require.resolve('vue'))
  const dir = dirname(require.resolve('typescript'))
  const files: Record<string, string> = {}
  function include(name: string) {
    const file = 'lib.' + name + '.d.ts'
    if (files[file]) return
    const text = readFileSync(join(dir, file), 'utf8')
    files[file] = text
    for (const ref of text.matchAll(/<reference lib="([\w.]+)"/g)) include(ref[1]!)
  }
  include('es2023')
  include('dom')
  include('dom.iterable')
  for (const name of ['runtime-dom', 'runtime-core', 'reactivity', 'shared']) {
    const path = dirname(vue.resolve('@vue/' + name + '/package.json'))
    files[name + '.d.ts'] = readFileSync(join(path, 'dist', name + '.d.ts'), 'utf8')
  }
  const dom = createRequire(vue.resolve('@vue/runtime-dom'))
  files['csstype.d.ts'] = readFileSync(join(dirname(dom.resolve('csstype/package.json')), 'index.d.ts'), 'utf8')
  return files
}

export function libraryPlugin() {
  const id = 'virtual:play-types'
  return {
    name: 'play:types',
    resolveId: (source: string) => source === id ? '\0' + id : undefined,
    load: (path: string) => path === '\0' + id ? 'export default ' + JSON.stringify(typeLibraries()) : undefined
  }
}
