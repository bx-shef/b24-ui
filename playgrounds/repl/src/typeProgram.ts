import ts from 'typescript'
import { publicComposables } from '../../../src/imports'

type Files = Record<string, string>

// A closed virtual file system. No tsconfig, project plugins, system files,
// package lookup or type acquisition. The worker is discarded after one run.
export function checkScripts(scripts: Files, libs: Files, baseline?: Files): string[] {
  const sources = new Map<string, string>()
  for (const [name, text] of Object.entries(libs)) sources.set('/lib/' + name, text)
  const macros = ['defineProps', 'defineEmits', 'defineModel', 'defineExpose', 'defineOptions', 'defineSlots', 'withDefaults']
  sources.set('/lib/macros.d.ts', macros.map(name => 'declare const ' + name + ': typeof import("vue").' + name).join('\n'))
  const names = new Map<string, string>()
  for (const [name, text] of Object.entries(scripts)) {
    const file = '/src/' + name + (name.endsWith('.vue') ? '.ts' : '')
    if (sources.has(file) || name.endsWith('.d.ts')) throw new Error('Нужны отдельные .ts и .vue без файлов деклараций.')
    names.set(file, name)
    sources.set(file, text)
  }
  const modules = new Map([['vue', 'runtime-dom'], ['csstype', 'csstype'], ...['shared', 'reactivity', 'runtime-core', 'runtime-dom'].map(name => ['@vue/' + name, name] as const)])
  const host: ts.CompilerHost = {
    getSourceFile(file, version) {
      const text = sources.get(file)
      return text == null ? undefined : ts.createSourceFile(file, text, version)
    },
    getDefaultLibFileName: () => '/lib/lib.es2023.d.ts',
    writeFile() {},
    getCurrentDirectory: () => '/src',
    getCanonicalFileName: name => name,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => '\n',
    fileExists: path => sources.has(path),
    readFile: path => sources.get(path),
    resolveModuleNames: specifiers => specifiers.map((id) => {
      const lib = modules.get(id)
      if (lib) return { resolvedFileName: '/lib/' + lib + '.d.ts', extension: ts.Extension.Dts }
      if (!id.startsWith('./')) return
      const path = '/src/' + id.slice(2) + (id.endsWith('.ts') ? '' : '.ts')
      if (names.has(path)) return { resolvedFileName: path, extension: ts.Extension.Ts }
    })
  }
  const program = ts.createProgram([...sources.keys()], {
    target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, moduleDetection: ts.ModuleDetectionKind.Force,
    types: [], noLib: true, allowImportingTsExtensions: true, noEmit: true, strict: true, skipLibCheck: true
  }, host)
  const problems = [...program.getSyntacticDiagnostics(), ...program.getSemanticDiagnostics()]
  const auto = Object.values(publicComposables).flat()
  const diagnostics = problems.map((d) => {
    const file = d.file
    const point = file?.getLineAndCharacterOfPosition(d.start ?? 0)
    const location = file && point ? (names.get(file.fileName) ?? 'Проект') + ':' + (point.line + 1) + ':' + (point.character + 1) : 'Проект'
    const message = ts.flattenDiagnosticMessageText(d.messageText, ' ')
    const dependency = message.match(/'([^']+)'/)?.[1] ?? ''
    if ((d.code === 2307 && !dependency.startsWith('.')) || (d.code === 2304 && auto.includes(dependency))) {
      return 'Нет деклараций в Play для ' + dependency
    }
    return location + ' TS' + d.code + ' ' + message.slice(0, 220)
  })
  if (!baseline) return diagnostics
  const previous = checkScripts(baseline, libs).map((item): string | undefined => {
    const point = /^([^:]+):(\d+):/.exec(item)
    if (!point) return item
    const name = point[1]!
    const before = baseline[name]
    const after = scripts[name]
    if (!before || !after || before === after) return item
    // An inserted import shifts later lines. Match only unique, intact lines.
    const old = before.split(/\r\n?|\n/)
    const current = after.split(/\r\n?|\n/)
    const line = old[Number(point[2]) - 1]
    if (!line || old.indexOf(line) !== old.lastIndexOf(line)) return
    const index = current.indexOf(line)
    if (index < 0 || index !== current.lastIndexOf(line)) return
    return name + ':' + (index + 1) + ':' + item.slice(point[0].length)
  })
  return diagnostics.filter((item) => {
    if (item.startsWith('Нет деклараций')) return false
    const index = previous.indexOf(item)
    if (index === -1) return true
    previous.splice(index, 1)
    return false
  })
}
