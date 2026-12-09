import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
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

  const copy = (transform = (text: string) => text) => {
    const dir = mkdtempSync(join(tmpdir(), 'readme-profile-'))
    copyFileSync(resolve(root, 'LICENSE'), join(dir, 'LICENSE'))
    mkdirSync(join(dir, 'docs/public'), { recursive: true })
    copyFileSync(resolve(root, 'docs/public/og-image.jpg'), join(dir, 'docs/public/og-image.jpg'))
    writeFileSync(join(dir, 'README.md'), transform(readFileSync(resolve(root, 'README.md'), 'utf8')))
    return join(dir, 'README.md')
  }

  it('копия README без порчи проходит --check', () => {
    expect(() => run('--check', 'b24-ui', copy())).not.toThrow()
  })

  it('--write дважды даёт тот же файл, а испорченный блок --check ловит и --write чинит', () => {
    const readme = copy(text => text.replace('Компоненты Nuxt и Vue для приложений Битрикс24.', 'Устаревший текст.'))
    expect(() => run('--check', 'b24-ui', readme)).toThrow()
    run('--write', 'b24-ui', readme)
    const once = readFileSync(readme, 'utf8')
    run('--write', 'b24-ui', readme)
    expect(readFileSync(readme, 'utf8')).toBe(once)
    expect(once).toBe(readFileSync(resolve(root, 'README.md'), 'utf8'))
  })

  it('одиночный или повторённый маркер — ошибка', () => {
    expect(() => run('--check', 'b24-ui', copy(text => text.replace('<!-- bx-shef-header:end -->', '')))).toThrow()
    expect(() => run('--check', 'b24-ui', copy(text => text + '\n<!-- bx-shef-family:start -->\n'))).toThrow()
  })
})
