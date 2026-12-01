import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { icons as bx24 } from '@bxshefby/icons-json'

/**
 * #171: в `@bxshefby/icons-json` 0.4.2 часть иконок переименована (`button-dots-black` → `button-dots`,
 * `social-cloud-sifre` → `social-cloud-password` …). Старые имена — алиасы Iconify: рисуются, но их нет
 * в каталоге и поиске, а до 1.0 их могут убрать. Здесь — ни одного имени-алиаса в репозитории: каждое
 * `i-bx24-…` / `i-bx24:…` в src, docs, skills, playgrounds, test и .sync — настоящая иконка
 * установленной коллекции. Вне test/ имя ещё и обязано существовать (в тестах бывают нарочно
 * несуществующие имена-образцы).
 */
const ROOTS = ['src', 'docs', 'skills', 'playgrounds', 'test', '.sync']
const BINARY = /\.(?:png|jpe?g|webp|gif|ico|woff2?|ttf|otf|zip)$/i
const NAME = /i-bx24[-:]([a-z0-9][a-z0-9-]*)/g
/** Не иконки: образец формы имени в комментарии разборщика имён. */
const NOT_ICONS = new Set(['x'])
/** Файлы, где старые имена названы нарочно: мутация здесь и проверка перехода старого имени в MCP. */
const DELIBERATE = new Set(['test/utils/icon-names-no-aliases.spec.ts', 'test/utils/mcp-icons-version.spec.ts'])

interface Use { file: string, name: string }

function uses(): Use[] {
  const files = execFileSync('git', ['ls-files', '--', ...ROOTS], { encoding: 'utf-8' }).split('\n').filter(f => f && !DELIBERATE.has(f) && !BINARY.test(f))
  return files.flatMap((file) => {
    let text: string
    try {
      text = readFileSync(file, 'utf-8')
    } catch {
      return []
    }
    return [...text.matchAll(NAME)].map(m => ({ file, name: m[1]! }))
  })
}

export function aliasUses(list: Use[], collection = bx24): string[] {
  const aliases = collection.aliases ?? {}
  return [...new Set(list.filter(u => u.name in aliases && !(u.name in collection.icons)).map(u => `${u.file}: i-bx24-${u.name} → i-bx24-${(aliases[u.name] as { parent: string }).parent}`))]
}

export function unknownUses(list: Use[], collection = bx24): string[] {
  const aliases = collection.aliases ?? {}
  return [...new Set(list
    .filter(u => !u.file.startsWith('test/') && !NOT_ICONS.has(u.name))
    .filter(u => !(u.name in collection.icons) && !(u.name in aliases))
    .map(u => `${u.file}: i-bx24-${u.name}`))]
}

describe('icon names are not aliases (#171)', () => {
  const all = uses()

  it('the scan finds the names', () => {
    expect(all.length).toBeGreaterThan(300)
    expect(Object.keys(bx24.aliases ?? {}).length).toBeGreaterThan(50)
  })

  it('no name in the repository is an alias of the installed collection', () => {
    expect(aliasUses(all)).toEqual([])
  })

  it('every name outside test/ exists in the installed collection', () => {
    expect(unknownUses(all)).toEqual([])
  })

  it('an old name is caught (mutation)', () => {
    const mutated = [{ file: 'src/runtime/dictionary/icons.ts', name: 'button-dots-black' }, { file: 'docs/x.vue', name: 'social-cloud-sifre' }]
    expect(aliasUses(mutated)).toEqual([
      'src/runtime/dictionary/icons.ts: i-bx24-button-dots-black → i-bx24-button-dots',
      'docs/x.vue: i-bx24-social-cloud-sifre → i-bx24-social-cloud-password'
    ])
  })
})
