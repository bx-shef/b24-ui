import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

const path = resolve(process.cwd(), 'deploy/templates/configure-ai.sh')
const script = readFileSync(path, 'utf-8')
const code = script.split('\n').filter(line => !/^\s*#/.test(line)).join('\n')

/**
 * Настройка DeepSeek на демо-стендах Chat, Chat Vue и Editor. Скрипт работает с секретом, поэтому его защиты держим тестом.
 */
describe('templates configure-ai.sh', () => {
  it('has valid bash syntax and is executable', () => {
    expect(spawnSync('bash', ['-n', path]).status).toBe(0)
    expect(execFileSync('test', ['-x', path]).toString()).toBe('')
  })

  it('is strict and keeps files private', () => {
    expect(script).toMatch(/^set -Eeuo pipefail$/m)
    expect(script).toMatch(/^umask 077$/m)
    expect(code).toContain('chmod 600')
  })

  it('reads the key hidden from the terminal and never prints it or passes it as an argument', () => {
    expect(code).toMatch(/read -rsp .* key <\/dev\/tty/)
    expect(code).not.toMatch(/--key|\$1.*key|echo[^\n]*\$key|printf[^\n]*\$key[^\n]*>&2|set -x/)
    // ключ уходит в curl через конфиг со стандартного ввода, а не списком аргументов
    expect(code).toContain('curl -fsS --max-time 20 -K - "$base/models"')
    expect(code).not.toMatch(/curl[^\n]*Authorization: Bearer \$key/)
  })

  it('checks the model against the account list before writing anything', () => {
    expect(code.indexOf('/models')).toBeLessThan(code.indexOf('set_env "$site.env"'))
    expect(code).toContain("index($m) != null")
  })

  it('writes the three env files and recreates only the three containers', () => {
    expect(code).toContain('for site in chat chat-vue editor')
    expect(code).toContain('up -d --force-recreate chat chat-vue editor')
  })

  it('refuses --public until the proxy overwrites X-Forwarded-For, and drops the old endpoint so the key cannot go elsewhere', () => {
    expect(code).toContain('proxy_set_header X-Forwarded-For $remote_addr;')
    expect(code.indexOf('X-Forwarded-For')).toBeLessThan(code.indexOf('read -rsp'))
    expect(code).toMatch(/for name in CHAT_BASE_URL CHAT_MODELS/)
    expect(code).toContain('base=https://api.deepseek.com')
  })

  it('is documented in the deploy README', () => {
    const readme = readFileSync(resolve(process.cwd(), 'deploy/templates/README.md'), 'utf-8')
    expect(readme).toContain('configure-ai.sh')
    expect(readme).toContain('deepseek-flash')
    expect(readme).toContain('NUXT_PUBLIC_PARTYKIT_HOST')
  })

  it('install-server.sh gives the stands the visitor address by overwriting X-Forwarded-For', () => {
    const install = readFileSync(resolve(process.cwd(), 'deploy/templates/install-server.sh'), 'utf-8')
    expect(install).toContain('proxy_set_header X-Forwarded-For \\$remote_addr;')
  })
})
