import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { glob } from 'tinyglobby'

/**
 * Agent-facing and reader-facing texts point at this fork, not the parent
 * (bx-shef/b24-ui#116, P0): a skill or page that links bitrix24.github.io/b24ui
 * or tells the reader `npx skills add bitrix24/b24ui` hands them the parent's
 * docs and skills. Links to the parent are fine only as attribution or history.
 */
const root = process.cwd()

const PATTERNS = [
  /bitrix24\.github\.io\/b24ui/,
  /skills add bitrix24\/b24ui/,
  /github\.com\/bitrix24\/b24ui(?!\/(?:issues|pull)\/\d)/,
  // Шаблоны родителя ставят пакет @bitrix24/…; шаблоны форка — bx-shef/b24-ui-template-* из каталога (#301)
  /github\.com\/bitrix24\/(?:templates-|starter-b24ui)/
]

/** Attribution and history: the migration chapter and a diff from the old module name. */
const ALLOWED = new Set([
  'docs/content/docs/1.getting-started/3.package.md',
  'docs/content/docs/4.typography/5.code.md',
  // `sources` каталога — оригиналы шаблонов, атрибуция (#301)
  'docs/content/templates.yml'
])

const files = await glob(['skills/**/*', 'docs/content/**/*', 'AGENTS.md'], {
  cwd: root,
  ignore: ['**/node_modules/**']
})

describe('links point at the fork', () => {
  it('scans skills and docs', () => {
    expect(files.some(f => f.startsWith('skills/'))).toBe(true)
    expect(files.length).toBeGreaterThan(150)
  })

  it('no parent site, parent skills or parent repository outside attribution', () => {
    const offenders = files
      .filter(f => !ALLOWED.has(f))
      .flatMap(f => readFileSync(resolve(root, f), 'utf8').split('\n')
        .map((line, i) => PATTERNS.some(p => p.test(line)) && !/Parent project:/.test(line) ? `${f}:${i + 1}` : null)
        .filter((x): x is string => x !== null))

    expect(offenders, 'use b24-ui.bx-shef.by and bx-shef/b24-ui').toEqual([])
  })
})
