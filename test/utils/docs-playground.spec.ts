import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { inflateSync } from 'node:zlib'
import { getPlaygroundBase, getPlaygroundUrl } from '../../docs/app/utils/playground'

const root = process.cwd()
const read = (path: string) => readFileSync(resolve(root, path), 'utf-8')

/** Раскодировать код из адреса песочницы (обратное действие к getPlaygroundUrl). */
function decode(url: string): string {
  const hash = url.slice(url.indexOf('#') + 1)
  const files = JSON.parse(inflateSync(Buffer.from(hash, 'base64')).toString('utf-8'))
  return files['App.vue']
}

describe('docs playground: адрес — свой сайт', () => {
  it('сайт в корне домена', () => {
    expect(getPlaygroundBase({ siteUrl: 'https://b24-ui.bx-shef.by', baseUrl: '' })).toBe('https://b24-ui.bx-shef.by/play/')
  })

  it('сайт с путём и лишними слэшами', () => {
    expect(getPlaygroundBase({ siteUrl: 'https://example.com/', baseUrl: '/b24ui/' })).toBe('https://example.com/b24ui/play/')
  })

  it('адрес сборки не задан — путь от корня, чужого домена нет', () => {
    expect(getPlaygroundBase()).toBe('/play/')
    expect(getPlaygroundUrl('<template />').startsWith('/play/#')).toBe(true)
  })

  it('getPlaygroundUrl: свой origin и baseURL, код в хэше', () => {
    const url = getPlaygroundUrl('<template><B24Button label="Привет" /></template>', {
      siteUrl: 'https://b24-ui.bx-shef.by',
      baseUrl: '/ui'
    })
    expect(url.startsWith('https://b24-ui.bx-shef.by/ui/play/#')).toBe(true)
    expect(url).not.toContain('github.io')
  })

  it('кодирование кода сохраняется: хэш раскодируется в тот же код, формат @vue/repl', () => {
    const code = '<script setup lang="ts">\nconst a = "ёж" + `x`\n</script>\n<template><B24Button label="Привет" /></template>'
    const url = getPlaygroundUrl(code, { siteUrl: 'https://s.example' })
    expect(decode(url)).toBe(code)
    // хэш — чистый base64 без символов, ломающих адрес
    expect(url.slice(url.indexOf('#') + 1)).toMatch(/^[A-Z0-9+/]+=*$/i)
  })
})

describe('docs playground: песочница родителя не вернулась', () => {
  const walk = (dir: string): string[] => readdirSync(dir).flatMap((name) => {
    if (['node_modules', '.nuxt', '.output', '.data', 'public'].includes(name)) return []
    const full = join(dir, name)
    return statSync(full).isDirectory() ? walk(full) : [full]
  })

  it('в docs/ нет адреса bitrix24.github.io/b24ui/play', () => {
    const offenders = walk(join(root, 'docs'))
      .filter(file => /\.(?:vue|ts|md|json|mjs|yml)$/.test(file))
      .filter(file => /bitrix24\.github\.io\/b24ui\/play/.test(readFileSync(file, 'utf-8')))
    expect(offenders).toEqual([])
  })

  it('кнопка примеров строит адрес от настроек сайта', () => {
    expect(read('docs/app/components/content/ComponentExample.vue')).toContain('getPlaygroundUrl(addVueImports(rawCode), config.public)')
    expect(read('docs/app/components/content/ComponentCode.vue')).toContain('runtimeConfig.public')
  })
})

describe('docs playground: сборка едет в образ сайта', () => {
  it('Dockerfile собирает песочницу до сборки сайта', () => {
    const docker = read('deploy/docs/Dockerfile')
    expect(docker.indexOf('pnpm run docs:play')).toBeGreaterThan(-1)
    expect(docker.indexOf('pnpm run docs:play')).toBeLessThan(docker.indexOf('pnpm run docs:build'))
  })

  it('пути в сборке песочницы относительные, а не /b24ui/play/', () => {
    const vite = read('playgrounds/repl/vite.config.ts')
    expect(vite).not.toContain('/b24ui/')
    expect(vite).toContain('\'./\'')
  })

  it('песочница не берёт ресурсы с bitrix24.github.io', () => {
    expect(read('playgrounds/repl/src/App.vue')).not.toContain('bitrix24.github.io')
  })

  it('каталог docs/public/play не хранится в git', () => {
    expect(read('.gitignore')).toContain('docs/public/play/')
  })

  it('дымовая проверка CI смотрит /play/', () => {
    const wf = read('.github/workflows/docs-image.yml')
    expect(wf).toContain('/play/')
  })
})
