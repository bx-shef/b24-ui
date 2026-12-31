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
type Detected = TailwindImport & { whole: boolean }
type Scan = { active: Set<string>, remaining: number, bytes: number }

async function readTailwindImport(path: string, scan: Scan): Promise<Detected | undefined> {
  if (--scan.remaining < 0) return
  const canonical = await realpath(path).catch(() => undefined)
  if (!canonical || scan.active.has(canonical)) return
  const info = await stat(canonical).catch(() => undefined)
  if (!info?.isFile() || info.size > scan.bytes) return
  scan.bytes -= info.size
  const css = await readFile(canonical, 'utf8').catch(() => undefined)
  if (css === undefined) return

  scan.active.add(canonical)
  let result: Detected | undefined
  for (const { specifier, prefix, layer } of stylesheets(css)) {
    let current: Detected
    if (THEME.test(specifier)) {
      const whole = !specifier.startsWith('tailwindcss/theme')
      current = { path, whole, prefix: prefix ?? null, layer: whole ? layer : undefined }
    } else {
      if (!/^\.{1,2}\/.*\.css$/i.test(specifier) || scan.remaining <= 0) continue
      const nested = await readTailwindImport(resolve(dirname(path), specifier), scan)
      if (!nested) continue
      current = {
        path: nested.path,
        whole: nested.whole,
        prefix: nested.prefix ?? prefix ?? null,
        layer: nested.whole ? [layer, nested.layer].filter(Boolean).join('.') || undefined : undefined
      }
    }
    // Tailwind retains the last explicit prefix across imports.
    if (!result || current.prefix) result = current
  }
  scan.active.delete(canonical)
  return result
}

/** Find the first entry stylesheet importing Tailwind, directly or via relative CSS. */
export async function findTailwindPrefix(paths: string[]): Promise<TailwindImport | undefined> {
  for (const path of paths) {
    const found = await readTailwindImport(path, { active: new Set(), remaining: 256, bytes: 16 * 1024 * 1024 })
    if (found) return { path: found.path, prefix: found.prefix, layer: found.layer }
  }
}
