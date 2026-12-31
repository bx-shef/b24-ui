import { readFile } from 'node:fs/promises'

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

/**
 * Reads the Tailwind CSS prefix of the first stylesheet that imports Tailwind CSS.
 * @param paths - The stylesheets, in order
 * @returns The stylesheet and its prefix, or `undefined` when none imports Tailwind CSS
 */
export async function findTailwindPrefix(paths: string[]): Promise<{ path: string, prefix: string | null, layer?: string } | undefined> {
  for (const path of paths) {
    const css = await readFile(path, 'utf8').catch(() => undefined)
    const prefix = css === undefined ? undefined : getTailwindPrefix(css)
    if (prefix !== undefined) {
      return { path, prefix, layer: getTailwindLayer(css!) }
    }
  }
}
