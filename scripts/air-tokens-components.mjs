#!/usr/bin/env node
/**
 * Собирает `src/runtime/air-design-tokens/reduced/` — air-токены для опции
 * модуля `tokens: 'components'` (#261): только то, что читают компоненты и
 * темы b24-ui, и их транзитивные зависимости. Как отбираются токены —
 * `scripts/lib/tokens-prune.mjs`.
 *
 *   node scripts/air-tokens-components.mjs          # перезаписать reduced/
 *   node scripts/air-tokens-components.mjs --check  # только сверить, 1 — устарело
 *
 * Результат закоммичен; что он свежий, сверяет
 * `test/utils/air-tokens-components.spec.ts`. Меняешь тему, компонент или
 * файлы токенов — перезапусти скрипт.
 */
import { readFileSync, readdirSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs'
import { join, relative, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseCss, tokenGraph, closure, prune, stringify, namesIn } from './lib/tokens-prune.mjs'

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..')

export const TOKENS_DIR = 'src/runtime/air-design-tokens'
export const REDUCED_DIR = `${TOKENS_DIR}/reduced`

/** Файлы токенов, которые обрезаются: `0*.css` в корне каталога токенов. */
const TOKEN_FILE_RE = /^0\d\d_[\w-]+\.css$/

/** Где ищем, какие токены читает код. */
const SOURCE_EXT_RE = /\.(?:css|ts|vue|js|mjs)$/

const HEADER = '/* Сгенерировано scripts/air-tokens-components.mjs (#261), не править руками. Токены для `tokens: \'components\'`. */'

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) walk(path, out)
    else out.push(path)
  }
  return out
}

/**
 * Считает сокращённый набор.
 *
 * @param {string} [root] корень репозитория
 * @returns {{ files: Map<string, string>, defined: Set<string>, keep: Set<string>, roots: Set<string> }}
 *   `files` — путь от корня репозитория → содержимое
 */
export function buildReduced(root = repoRoot) {
  const tokensDir = join(root, TOKENS_DIR)
  const reducedDir = join(root, REDUCED_DIR)
  const index = readFileSync(join(tokensDir, 'index.css'), 'utf8')
  const imports = [...index.matchAll(/@import\s+'\.\/([^']+)'\s*;/g)].map(m => m[1])

  const tokenFiles = imports.filter(file => TOKEN_FILE_RE.test(file))
  const trees = new Map(tokenFiles.map(file => [file, parseCss(readFileSync(join(tokensDir, file), 'utf8'))]))
  const { defined, deps, plainRefs } = tokenGraph([...trees.values()])

  // Корни: имена из всего `src/`, кроме самих файлов токенов, исходных JSON
  // дизайн-системы (в сборку не попадают) и нашего же результата.
  const roots = new Set(plainRefs)
  for (const path of walk(join(root, 'src'))) {
    if (!SOURCE_EXT_RE.test(path)) continue
    if (path.startsWith(reducedDir) || path.startsWith(join(tokensDir, 'design-tokens'))) continue
    if (dirname(path) === tokensDir && TOKEN_FILE_RE.test(relative(tokensDir, path))) continue
    for (const name of namesIn(readFileSync(path, 'utf8'))) roots.add(name)
  }

  const keep = closure(defined, deps, roots)

  const files = new Map()
  const lines = [HEADER]
  for (const file of imports) {
    if (!trees.has(file)) {
      lines.push(`@import '../${file}';`)
      continue
    }
    const pruned = prune(trees.get(file), keep)
    if (!pruned.length) continue
    files.set(`${REDUCED_DIR}/${file}`, `${HEADER}\n${stringify(pruned)}\n`)
    lines.push(`@import './${file}';`)
  }
  files.set(`${REDUCED_DIR}/index.css`, `${lines.join('\n')}\n`)

  return { files, defined, keep, roots }
}

function main() {
  const check = process.argv.includes('--check')
  const { files, defined, keep } = buildReduced()
  const reducedDir = join(repoRoot, REDUCED_DIR)
  const existing = existsSync(reducedDir) ? readdirSync(reducedDir).map(f => `${REDUCED_DIR}/${f}`) : []

  if (check) {
    const stale = [...files].filter(([path, css]) => !existsSync(join(repoRoot, path)) || readFileSync(join(repoRoot, path), 'utf8') !== css).map(([path]) => path)
    const extra = existing.filter(path => !files.has(path))
    if (stale.length || extra.length) {
      console.error(`Устарело: ${[...stale, ...extra].join(', ')}\nЗапустите node scripts/air-tokens-components.mjs`)
      process.exit(1)
    }
    console.log(`reduced/ свежий: ${keep.size} из ${defined.size} токенов`)
    return
  }

  rmSync(reducedDir, { recursive: true, force: true })
  mkdirSync(reducedDir, { recursive: true })
  for (const [path, css] of files) writeFileSync(join(repoRoot, path), css)
  console.log(`${REDUCED_DIR}: ${keep.size} из ${defined.size} токенов, ${files.size} файлов`)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main()
}
