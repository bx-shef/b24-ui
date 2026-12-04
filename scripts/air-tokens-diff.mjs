/**
 * Сверка наших air-токенов с живым Битрикс24 (#228).
 *
 *   node scripts/air-tokens-diff.mjs                       # портал по умолчанию
 *   node scripts/air-tokens-diff.mjs ./air-design-tokens.css
 *   node scripts/air-tokens-diff.mjs https://<портал>/bitrix/js/ui/design-tokens/air/dist/air-design-tokens.css
 *   node scripts/air-tokens-diff.mjs <вход> --json         # машинный вывод
 *   node scripts/air-tokens-diff.mjs <вход> --missing      # показать и пропавшие у портала
 *   node scripts/air-tokens-diff.mjs <вход> --check        # код 1, если есть новые или изменённые
 *   node scripts/air-tokens-diff.mjs <вход> --write        # перенести новые и выровнять значения в наших файлах
 *
 * Вход — путь или URL CSS портала (файл открывается без входа). Выход — по
 * контекстам (light, dark, edge-light, edge-dark, global, tools): новые у
 * портала, изменённые по значению (после подстановки `var()`), пропавшие у
 * портала. Пропавшие — старые палитры, их не удаляем: на них опирается
 * совместимость. Логика — `scripts/lib/air-tokens.mjs`.
 *
 * После `--write` пересоберите набор для `tokens: 'components'` (#261):
 * `node scripts/air-tokens-components.mjs`.
 */
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { applyDiff, diffTokens, formatReport, hasDrift } from './lib/air-tokens.mjs'

const DEFAULT_URL = 'https://bel.bitrix24.by/bitrix/js/ui/design-tokens/air/dist/air-design-tokens.css'

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..')
const tokensDir = join(repoRoot, 'src', 'runtime', 'air-design-tokens')

const args = process.argv.slice(2)
const input = args.find(a => !a.startsWith('--')) ?? DEFAULT_URL

async function load(source) {
  if (/^https?:\/\//.test(source)) {
    const res = await fetch(source)
    if (!res.ok) throw new Error(`${source}: HTTP ${res.status}`)
    return res.text()
  }
  return readFile(source, 'utf8')
}

const portalCss = await load(input)
const files = {}
for (const name of await readdir(tokensDir)) {
  if (name.endsWith('.css')) files[name] = await readFile(join(tokensDir, name), 'utf8')
}

const result = diffTokens(portalCss, files)

if (args.includes('--json')) {
  process.stdout.write(JSON.stringify(result, null, 2) + '\n')
} else {
  process.stdout.write(formatReport(result, { showMissing: args.includes('--missing') }) + '\n')
}

if (args.includes('--write')) {
  for (const [name, css] of Object.entries(applyDiff(result, files))) {
    await writeFile(join(tokensDir, name), css)
    process.stderr.write(`записан ${name}\n`)
  }
} else if (args.includes('--check') && hasDrift(result)) {
  process.exitCode = 1
}
