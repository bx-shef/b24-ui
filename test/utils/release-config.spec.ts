import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import config from '../../release-please-config.json'

/**
 * Holds the release order shared by the family — UI, JS SDK, Icons (#237,
 * bx-shef/b24-js-sdk#206): only a change to the package cuts a version, and the
 * changelog is in Russian with the same section names in all three.
 *
 * `exclude-paths` is matched the way release-please matches it: a commit is
 * left out when every file it touches equals an excluded path or lies under one
 * (`path/…`). So the danger runs both ways — a missing entry releases the
 * package for a site edit (SDK 3.3.1 came from a `fix(docs)`), and an entry
 * that covers something shipped to npm silently drops a real change.
 */
const pkg = config.packages['.'] as {
  'exclude-paths': string[]
  'changelog-sections': { type: string, section: string, hidden?: boolean }[]
}
const excluded = pkg['exclude-paths']

function isExcluded(file: string): boolean {
  return excluded.some(path => file === path || file.startsWith(`${path}/`))
}

const root = process.cwd()
const packageJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { files: string[] }

describe('release-please: what cuts a version', () => {
  it.each([
    'docs', 'showcase', 'deploy', '.github', 'playgrounds', 'test', 'scripts', 'skills', '.sync', 'AGENTS.md'
  ])('excludes `%s`', (path) => {
    expect(excluded).toContain(path)
  })

  it.each(excluded.map(path => [path]))('`%s` exists — a typo would exclude nothing', (path) => {
    expect(existsSync(join(root, path))).toBe(true)
  })

  it.each([
    'src/runtime/components/Button.vue',
    'src/module.ts',
    'package.json',
    'pnpm-lock.yaml',
    'build.config.ts',
    'vue-plugin.d.ts',
    'README.md',
    'LICENSE'
  ])('keeps `%s`, which reaches npm', (file) => {
    expect(isExcluded(file)).toBe(false)
  })

  // The tarball is what users get. Whatever `files` ships — the README is the
  // package's own documentation on npmjs.com — must be able to cut a release.
  it.each(packageJson.files.map(file => [file]))('does not exclude `%s` from `files` in package.json', (file) => {
    expect(isExcluded(file)).toBe(false)
  })

  it('excludes a site-only change by path, not by type', () => {
    expect(isExcluded('docs/content/docs/2.components/button.md')).toBe(true)
    expect(isExcluded('deploy/docker-compose.yml')).toBe(true)
    expect(isExcluded('.github/workflows/ci.yml')).toBe(true)
    // A prefix, not a substring: `docs-foo` is not `docs`.
    expect(isExcluded('docs-foo/x.md')).toBe(false)
  })
})

describe('release-please: changelog sections', () => {
  const byType = Object.fromEntries(pkg['changelog-sections'].map(entry => [entry.type, entry]))

  // Names as in bx-shef/b24-icons — the three repositories read the same.
  it.each([
    ['feat', 'Новое'],
    ['feature', 'Новое'],
    ['fix', 'Исправления'],
    ['perf', 'Производительность'],
    ['revert', 'Откаты'],
    ['security', 'Безопасность'],
    ['deps', 'Зависимости'],
    ['refactor', 'Изменения'],
    ['build', 'Изменения'],
    ['docs', 'Документация']
  ])('`%s` is shown as «%s»', (type, section) => {
    expect(byType[type]?.section).toBe(section)
    expect(byType[type]?.hidden ?? false).toBe(false)
  })

  // Hidden, not absent: an absent type is rejected by assert-commit-parses.mjs,
  // and a breaking one would render under a raw heading (#437).
  it.each(['test', 'ci', 'chore', 'style'])('`%s` has a hidden section', (type) => {
    expect(byType[type]?.hidden).toBe(true)
  })

  it('has no English section left over', () => {
    for (const entry of pkg['changelog-sections']) {
      if (!entry.hidden) expect(entry.section).toMatch(/^[\p{Script=Cyrillic} ]+$/u)
    }
  })
})
