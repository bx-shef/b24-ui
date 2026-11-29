import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf-8')

// В общей сети proxy-net имя сервиса compose — DNS-имя. «docs» было и у b24-js-sdk: прокси отдавал по домену
// b24-ui то наш, то их сайт (bx-shef/b24-ui#152). Имя сервиса — только уникальное.
describe('docs deploy: уникальное имя сервиса compose', () => {
  it.each(['deploy/docs/docker-compose.prod.yml', 'deploy/docs/install-server.sh'])('%s', (file) => {
    const text = read(file)
    expect(text).toMatch(/^ {2}b24-ui-docs:$/m)
    expect(text).not.toMatch(/^ {2}docs:$/m)
  })
})
