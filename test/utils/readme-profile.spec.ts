import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(__dirname, '../..')
const script = resolve(root, 'scripts/readme-profile.mjs')
const run = (...args: string[]) => execFileSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8' })

describe('README: паспорт репозитория (#203)', () => {
  it('шапка README совпадает с реестром паспортов', () => {
    expect(() => run('--check', 'b24-ui', 'README.md')).not.toThrow()
  })

  it('шапка размечена ровно один раз', () => {
    const readme = readFileSync(resolve(root, 'README.md'), 'utf8')
    expect(readme.match(/<!-- bx-shef-header:start -->/g)).toHaveLength(1)
    expect(readme.match(/<!-- bx-shef-header:end -->/g)).toHaveLength(1)
  })

  it('--metadata отдаёт описание, сайт и темы', () => {
    const meta = JSON.parse(run('--metadata', 'b24-ui'))
    expect(meta.website).toMatch(/^https:\/\/b24-ui\.bx-shef\.by\/?$/)
    expect(Array.isArray(meta.topics)).toBe(true)
  })

  it('незнакомый репозиторий — ошибка, а не тихий успех', () => {
    expect(() => run('--check', 'not-a-bx-shef-repo', 'README.md')).toThrow()
  })
})
