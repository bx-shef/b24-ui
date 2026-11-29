import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

// #157: без NUXT_PUBLIC_GIT_URL ссылки на репозиторий (`${gitUrl}/releases`) становились
// адресами сайта, и prerender `docs:build` падал на 404 /releases.
describe('docs: gitUrl по умолчанию', () => {
  it('пустая переменная даёт адрес репозитория, а не пустую строку', () => {
    const config = readFileSync(resolve(process.cwd(), 'docs/nuxt.config.ts'), 'utf-8')
    const line = config.split('\n').find(l => l.startsWith('const gitUrl ='))
    expect(line).toBeDefined()
    expect(line).toMatch(/NUXT_PUBLIC_GIT_URL \|\| 'https:\/\/github\.com\/bx-shef\/b24-ui'/)
  })
})
