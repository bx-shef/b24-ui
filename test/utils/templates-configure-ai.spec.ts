import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

const path = resolve(process.cwd(), 'deploy/templates/configure-ai.sh')
const script = readFileSync(path, 'utf-8')
const code = script.split('\n').filter(line => !/^\s*#/.test(line)).join('\n')
const KEY = 'sk-test-0123456789abcdef'
const compose = spawnSync('which', ['docker'], { encoding: 'utf8' }).stdout?.trim()
const hasTools = !!compose && spawnSync(compose, ['compose', 'version']).status === 0 && ['flock', 'jq'].every(tool => spawnSync('which', [tool]).status === 0)

/**
 * Настройка DeepSeek на демо-стендах Chat, Chat Vue и Editor. Скрипт работает с секретом и правит прод-файлы,
 * поэтому его защиты держим тестом, который его выполняет (docker и curl подменены заглушками).
 */
function sandbox(models = '{"data":[{"id":"deepseek-flash"},{"id":"deepseek-v4-pro"}]}', answers: Record<string, string> = {}) {
  const root = mkdtempSync(join(tmpdir(), 'configure-ai-'))
  const bin = join(root, 'bin')
  const dir = join(root, 'dir')
  mkdirSync(bin)
  mkdirSync(dir)
  const log = join(root, 'stub.log')
  writeFileSync(join(dir, 'compose.yml'), 'services:\n' + ['chat', 'chat-vue', 'editor'].map(site => `  ${site}:\n    image: scratch\n    env_file: ${site}.env`).join('\n'))
  for (const site of ['chat', 'chat-vue', 'editor']) {
    writeFileSync(join(dir, `${site}.env`), 'CHAT_OPERATOR_TOKEN=keep&me\nCHAT_BASE_URL = https://old.example/v1\nCHAT_BASE_URL\nexport CHAT_MODELS=a,b\nOTHER=a|b\\c')
  }
  writeFileSync(join(bin, 'docker'), `#!/bin/sh\ncase " $* " in *" config "*) exec "${compose}" "$@";; esac\necho "docker $*" >> "$STUBLOG"\n`)
  const json = (site: string, fallback: string) => JSON.stringify(answers[site] ?? fallback)
  writeFileSync(join(bin, 'curl'), `#!/bin/sh
cfg=
case "$*" in *"-K -"*) cfg=$(cat);; esac
echo "curl $* | stdin-has-key=$(printf '%s' "$cfg" | grep -c Bearer)" >> "$STUBLOG"
case "$*" in
  *api.deepseek.com/models*) printf '%s' '${models}' ;;
  *chat-vue.templates*) printf '%s' ${json('chat-vue', '{"configured":true,"publicAccess":true}')} ;;
  *chat.templates*) printf '%s' ${json('chat', '{"configured":true,"requiresToken":false}')} ;;
  *editor.templates*) printf '%s' ${json('editor', '{"enabled":true,"requiresToken":false,"publicAccess":true}')} ;;
esac
`)
  chmodSync(join(bin, 'docker'), 0o755)
  chmodSync(join(bin, 'curl'), 0o755)
  const proxy = join(root, 'proxy.conf')
  const proxyServers = ['chat', 'chat-vue', 'editor'].map(site => `server {
  listen 443 ssl;
  server_name ${site}.templates.bx-shef.by;
  location / {
    proxy_set_header X-Forwarded-For $remote_addr;
  }
}`)
  writeFileSync(proxy, proxyServers.join('\n'))
  const run = (args: string[], key = KEY) => spawnSync('bash', [path, '--key-stdin', ...args], {
    input: key + '\n',
    encoding: 'utf-8',
    env: {
      PATH: `${bin}:${process.env.PATH}`, HOME: root, STUBLOG: log, B24_TEMPLATES_DIR: dir, B24_PROXY_CONF: proxy,
      B24_CHECK_TRIES: '1', B24_CHECK_DELAY: '0'
    }
  })
  const env = (site: string) => readFileSync(join(dir, `${site}.env`), 'utf-8')
  const stub = () => {
    try {
      return readFileSync(log, 'utf-8')
    } catch {
      return ''
    }
  }
  return { run, env, stub, proxy, dir }
}

describe('templates configure-ai.sh', () => {
  it('has valid bash syntax and is executable', () => {
    expect(spawnSync('bash', ['-n', path]).status).toBe(0)
    expect(execFileSync('test', ['-x', path]).toString()).toBe('')
  })

  it('is strict, keeps files private and reads the key hidden from the terminal', () => {
    expect(script).toMatch(/^set -Eeuo pipefail$/m)
    expect(script).toMatch(/^umask 077$/m)
    expect(code).toMatch(/read -rsp .* key <\/dev\/tty/)
    expect(code).not.toMatch(/--key |\$1.*key|echo[^\n]*\$key|set -x/)
  })

  it.skipIf(!hasTools)('writes the three env files: keeps foreign lines, drops the old endpoint, mode 600, key only in the files', () => {
    const box = sandbox()
    const res = box.run(['--public', '--partykit-host', 'rooms.example.org'])
    expect(res.status, res.stderr).toBe(0)
    for (const site of ['chat', 'chat-vue', 'editor']) {
      const text = box.env(site)
      expect(text).toContain('CHAT_OPERATOR_TOKEN=keep&me')
      expect(text).toContain('OTHER=a|b\\c')
      expect(text).not.toMatch(/CHAT_BASE_URL|CHAT_MODELS/)
      expect(text).toContain('CHAT_PROVIDER=deepseek')
      expect(text).toContain('CHAT_MODEL=deepseek-flash')
      expect(text).toContain(`CHAT_API_KEY=${KEY}`)
      expect(text).toContain('CHAT_PUBLIC_ACCESS=1')
      expect(statSync(join(box.dir, `${site}.env`)).mode & 0o777).toBe(0o600)
    }
    expect(box.env('editor')).toContain('NUXT_PUBLIC_PARTYKIT_HOST=rooms.example.org')
    expect(box.env('chat')).not.toContain('NUXT_PUBLIC_PARTYKIT_HOST')
    expect(box.stub()).toContain('up -d --force-recreate chat chat-vue editor')
    // ключ уходит в curl конфигом со стандартного ввода и больше нигде не светится
    expect(box.stub()).toContain('-K - https://api.deepseek.com/models | stdin-has-key=1')
    expect(box.stub()).not.toContain(KEY)
    expect(res.stdout + res.stderr).not.toContain(KEY)
  })

  it.skipIf(!hasTools)('a plain rerun (key rotation) keeps the public mode and the model; --no-public closes it', () => {
    const box = sandbox()
    expect(box.run(['--public', '--model', 'deepseek-v4-pro']).status).toBe(0)
    const rerun = box.run([], 'sk-rotated-0123456789abcdef')
    expect(rerun.status, rerun.stderr).toBe(0)
    expect(box.env('chat')).toContain('CHAT_PUBLIC_ACCESS=1')
    expect(box.env('chat')).toContain('CHAT_MODEL=deepseek-v4-pro')
    expect(box.env('chat')).toContain('CHAT_API_KEY=sk-rotated-0123456789abcdef')
    expect(box.env('chat').match(/CHAT_API_KEY=/g)).toHaveLength(1)
    const closed = box.run(['--no-public'], 'sk-rotated-0123456789abcdef')
    expect(closed.status, closed.stderr).toBe(1) // заглушки отвечают как для открытого режима: проверка закрытого режима красная
    expect(box.env('chat')).toContain('CHAT_PUBLIC_ACCESS=0')
  })

  it.skipIf(!hasTools)('checks that the stands really run in the requested mode instead of trusting configured/enabled', () => {
    const box = sandbox(undefined, { 'chat-vue': '{"configured":true}' })
    const res = box.run(['--public'])
    expect(res.status).toBe(1)
    expect(res.stderr).toContain('FAIL chat-vue.templates.bx-shef.by/api/provider')
    expect(res.stdout).toContain('OK chat.templates.bx-shef.by/api/model')
    expect(res.stdout).toContain('OK editor.templates.bx-shef.by/api/provider')
  })

  it.skipIf(!hasTools)('requires explicit closed flags from all three demos in private mode', () => {
    const responses = {
      'chat': '{"configured":true,"requiresToken":true}',
      'chat-vue': '{"configured":true,"publicAccess":false}',
      'editor': '{"enabled":true,"requiresToken":true}'
    }
    expect(sandbox(undefined, responses).run(['--no-public']).status).toBe(0)
    for (const editor of ['{"enabled":true,"requiresToken":false}', '{"enabled":true}']) {
      expect(sandbox(undefined, { ...responses, editor }).run(['--no-public']).status).toBe(1)
    }
  })

  it.skipIf(!hasTools)('refuses --public until the proxy overwrites X-Forwarded-For, before touching anything', () => {
    const box = sandbox()
    writeFileSync(box.proxy, 'server {}\n')
    const before = box.env('chat')
    const res = box.run(['--public'])
    expect(res.status).toBe(1)
    expect(res.stderr).toContain('X-Forwarded-For')
    expect(box.env('chat')).toBe(before)
    expect(box.stub()).not.toContain('docker')
  })

  it.skipIf(!hasTools)('rejects a missing private token before rotating any key', () => {
    const box = sandbox()
    writeFileSync(join(box.dir, 'editor.env'), 'CHAT_OPERATOR_TOKEN="" # placeholder\n')
    const before = box.env('chat')
    expect(box.run(['--no-public']).status).toBe(1)
    expect(box.env('chat')).toBe(before)
    expect(box.stub()).toBe('')
  })

  it.skipIf(!hasTools)('checks the model against the account list before writing anything', () => {
    const box = sandbox('{"data":[{"id":"deepseek-v4-pro"}]}')
    const before = box.env('chat')
    const res = box.run(['--public'])
    expect(res.status).toBe(1)
    expect(res.stderr).toContain('is not in the account list')
    expect(box.env('chat')).toBe(before)
    expect(box.stub()).not.toContain('docker')
  })

  it.skipIf(!hasTools)('rejects a malformed key, model and host before any call', () => {
    const box = sandbox()
    expect(box.run(['--public'], 'short').status).toBe(2)
    expect(box.run(['--model', 'a b']).status).toBe(2)
    expect(box.run(['--partykit-host', 'https://x/y']).status).toBe(2)
    expect(box.stub()).toBe('')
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
