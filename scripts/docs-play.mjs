/**
 * Кладёт сборку песочницы (`playgrounds/repl/dist`) в `docs/public/play`: сайт документации (Nuxt/Nitro)
 * отдаёт `docs/public` как статику, так песочница оказывается на `<сайт>/play/`.
 *
 *   pnpm run docs:play    # repl:build + копирование
 *
 * Пути в сборке относительные (`base: './'` в playgrounds/repl/vite.config.ts), поэтому путь сайта
 * (`NUXT_PUBLIC_BASE_URL`) в неё не вшивается. Каталог `docs/public/play` в git не хранится.
 */
import { cpSync, existsSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(repoRoot, 'playgrounds', 'repl', 'dist')
const target = join(repoRoot, 'docs', 'public', 'play')

if (!existsSync(join(dist, 'index.html'))) {
  console.error('playgrounds/repl/dist/index.html не найден: сначала pnpm run repl:build')
  process.exit(1)
}

rmSync(target, { recursive: true, force: true })
cpSync(dist, target, { recursive: true })
console.log(`песочница: ${dist} → ${target}`)
