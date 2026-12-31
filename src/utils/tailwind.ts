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

function* stylesheets(css: string) {
  for (const [source, ...params] of imports(css)) {
    const specifier = source?.match(/^(?:url\()?["']([^"']+)["']\)?$/)?.[1]
    if (!specifier) continue
    const prefix = params.find(param => /^prefix\([a-z]+\)$/.test(param))?.slice(7, -1)
    const layer = params.find(param => /^layer\(\s*[\w.-]+\s*\)$/.test(param))?.slice(6, -1).trim()
    yield { specifier, prefix, layer }
  }
}

export function getTailwindLayer(css: string) {
  for (const { specifier, layer } of stylesheets(css)) {
    if (/^tailwindcss(?:\/index\.css)?$/.test(specifier)) return layer
  }
}

export function getTailwindPrefix(css: string): string | null | undefined {
  let result: string | null | undefined
  for (const { specifier, prefix } of stylesheets(css)) {
    if (THEME.test(specifier)) result = prefix ?? result ?? null
  }
  return result
}

type TailwindImport = { path: string, prefix: string | null, layer?: string }

// Bound work for recursive imports, including cycles through symlinks.
type Scan = {
  active: Set<string>
  remaining: number
  bytes: number
  theme?: { path: string, prefix: string | null }
  utilities?: { layer?: string }
}

async function scanImports(path: string, scan: Scan, outer?: { prefix?: string, layer?: string }): Promise<void> {
  if (--scan.remaining < 0) return
  const canonical = await realpath(path).catch(() => undefined)
  if (!canonical || scan.active.has(canonical) || (outer && !/\.css$/i.test(canonical))) return
  const info = await stat(canonical).catch(() => undefined)
  if (!info?.isFile() || info.size > scan.bytes) return
  scan.bytes -= info.size
  const css = await readFile(canonical, 'utf8').catch(() => undefined)
  if (css === undefined) return

  scan.active.add(canonical)
  for (const entry of stylesheets(css)) {
    const { specifier } = entry
    const prefix = entry.prefix ?? outer?.prefix
    const layer = [outer?.layer, entry.layer].filter(Boolean).join('.') || undefined
    if (/^\.{1,2}\/.*\.css$/i.test(specifier)) {
      if (scan.remaining > 0) await scanImports(resolve(dirname(path), specifier), scan, { prefix, layer })
      continue
    }
    // The last explicit theme prefix and first utilities outlet are independent.
    if (THEME.test(specifier) && (!scan.theme || prefix)) scan.theme = { path, prefix: prefix ?? null }
    if (/^tailwindcss(?:\/(?:index|utilities)(?:\.css)?)?$/.test(specifier)) {
      scan.utilities ??= { layer: specifier.startsWith('tailwindcss/utilities') ? outer?.layer : layer }
    }
  }
  scan.active.delete(canonical)
}

/** Find the first entry stylesheet importing Tailwind, directly or via relative CSS. */
export async function findTailwindPrefix(paths: string[]): Promise<TailwindImport | undefined> {
  for (const path of paths) {
    const scan: Scan = { active: new Set(), remaining: 256, bytes: 16 * 1024 * 1024 }
    await scanImports(path, scan)
    if (scan.theme) return { ...scan.theme, layer: scan.utilities?.layer }
  }
}
