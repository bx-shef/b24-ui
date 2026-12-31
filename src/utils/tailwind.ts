import { readFile, realpath, stat } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

// Consume strings and comments as whole tokens. Only top-level imports can
// configure Tailwind, and prefix(...) in a supports() condition is not an option.
const TOKEN = /\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\\[\s\S]|[{}();/]|[^\s{}();"'\\/]+/g
const THEME = /^tailwindcss(?:\/(?:index|theme)(?:\.css)?)?$/

function* imports(css: string) {
  let depth = 0
  let statement: string[] = []
  let group = ''
  let parentheses = 0
  let end = 0
  for (const match of css.matchAll(TOKEN)) {
    const token = match[0]
    const gap = match.index! > end
    end = match.index! + token.length
    if (token.startsWith('/*')) continue
    if (!parentheses && token === '{') depth++
    if (!parentheses && token === '}') {
      depth--
      statement = []
      continue
    }
    if (depth) continue
    if (token === '(') {
      if (!parentheses) group = gap ? '' : statement.pop() ?? ''
      parentheses++
    }
    if (parentheses) {
      group += gap ? ' ' + token : token
      if (token === ')' && --parentheses === 0) statement.push(group)
    } else if (token === ';') {
      if (statement[0] === '@import') yield statement.slice(1)
      statement = []
    } else {
      statement.push(token)
    }
  }
  if (statement[0] === '@import') yield statement.slice(1)
}

export function getTailwindLayer(css: string) {
  for (const [source, ...params] of imports(css)) {
    if (!source || !/^(?:url\()?["']tailwindcss(?:\/index\.css)?["']\)?$/.test(source)) continue
    return params.find(param => /^layer\(\s*[\w.-]+\s*\)$/.test(param))?.slice(6, -1).trim()
  }
}

export function getTailwindPrefix(css: string): string | null | undefined {
  let imported = false
  for (const [source, ...params] of imports(css)) {
    const specifier = source?.match(/^(?:url\()?["']([^"']+)["']\)?$/)?.[1]
    if (!specifier || !THEME.test(specifier)) continue
    imported = true
    const prefix = params.find(param => /^prefix\([a-z]+\)$/.test(param))
    if (prefix) return prefix.slice(7, -1)
  }
  return imported ? null : undefined
}

type TailwindImport = { path: string, prefix: string | null, layer?: string }

async function readTailwindImport(path: string, seen: Set<string>): Promise<TailwindImport | undefined> {
  const canonical = await realpath(path).catch(() => undefined)
  if (!canonical || seen.has(canonical)) return
  seen.add(canonical)
  if (!await stat(canonical).then(info => info.isFile(), () => false)) return
  const css = await readFile(canonical, 'utf8').catch(() => undefined)
  if (css === undefined) return

  const prefix = getTailwindPrefix(css)
  if (prefix !== undefined) return { path, prefix, layer: getTailwindLayer(css) }

  // Only relative paths can be resolved without the bundler.
  for (const [source] of imports(css)) {
    const relative = source?.match(/^(?:url\(\s*)?["'](\.{1,2}\/[^"']+)["']\s*\)?$/)?.[1]
    if (!relative) continue
    const found = await readTailwindImport(resolve(dirname(path), relative), seen)
    if (found) return found
  }
}

/** Find the first direct or relative Tailwind import in stylesheet order. */
export async function findTailwindPrefix(paths: string[]): Promise<TailwindImport | undefined> {
  const seen = new Set<string>()
  for (const path of paths) {
    const found = await readTailwindImport(path, seen)
    if (found) return found
  }
}
