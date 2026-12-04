import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf-8')

// Чат ходит в MCP соседнего сайта на том же сервере; по внешнему IP из контейнера — таймаут (hairpin NAT).
describe('docs deploy: домен SDK внутри контейнера ведёт на хост', () => {
  it.each(['deploy/docs/docker-compose.prod.yml', 'deploy/docs/install-server.sh'])('%s', (file) => {
    expect(read(file)).toMatch(/extra_hosts:[\t\v\f\r \xA0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]*\n\s*- "b24-js-sdk\.bx-shef\.by:host-gateway"/)
  })
})
