import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { addVueImports } from '../../docs/app/utils/vue-imports'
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
  it('сайт в корне домена — путь без домена', () => {
    expect(getPlaygroundBase({ baseUrl: '' })).toBe('/play/')
    expect(getPlaygroundBase()).toBe('/play/')
  })

  it('сайт с путём и лишними слэшами', () => {
    expect(getPlaygroundBase({ baseUrl: '/b24ui/' })).toBe('/b24ui/play/')
  })

  it('адрес не зависит от siteUrl сборки: домена в нём нет', () => {
    const url = getPlaygroundUrl('<template />', { siteUrl: 'https://docs.example.com', baseUrl: '/ui' } as never)
    expect(url.startsWith('/ui/play/#')).toBe(true)
    expect(url).not.toContain('http')
    expect(url).not.toContain('github.io')
  })

  it('кодирование кода сохраняется: хэш раскодируется в тот же код, формат @vue/repl', () => {
    const code = '<script setup lang="ts">\nconst a = "ёж" + `x`\n</script>\n<template><B24Button label="Привет" /></template>'
    const url = getPlaygroundUrl(code)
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
    expect(read('docs/app/components/content/ComponentExampleBody.vue')).toContain('getExamplePlaygroundUrl(addVueImports(rawCode), config.public)')
    expect(read('docs/app/components/content/ComponentCodeBody.vue')).toContain('runtimeConfig.public')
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

  it('Icon песочницы — Vue-вариант и при собранном dist/ (образ сайта, CI)', () => {
    const plugin = read('playgrounds/repl/vue-overrides.ts')
    expect(plugin).toContain('components/Icon.vue')
    expect(plugin).toContain('vue/components/Icon.vue')
    expect(read('playgrounds/repl/vite.config.ts')).toContain('vueOverrides()')
    expect(read('playgrounds/repl/vite.config.bundle.ts')).toContain('vueOverrides()')
  })

  it('песочница использует фирменный значок сайта по относительному адресу', () => {
    expect(read('playgrounds/repl/index.html')).toContain('href="../../docs/public/favicon.svg"')
  })

  it('каталог docs/public/play не хранится в git', () => {
    expect(read('.gitignore')).toContain('docs/public/play/')
  })

  it('дымовая проверка CI смотрит /play/', () => {
    const wf = read('.github/workflows/docs-image.yml')
    expect(wf).toContain('/play/')
  })
})

describe('docs playground: интерфейс по-русски', () => {
  const html = read('playgrounds/repl/index.html')
  const app = read('playgrounds/repl/src/App.vue')

  it('страница песочницы: lang=ru, русский заголовок и описание, закрыта от поиска', () => {
    expect(html).toContain('<html lang="ru"')
    expect(html).toContain('<title>Песочница — Bitrix24 UI</title>')
    const description = /<meta name="description" content="([^"]*)"/.exec(html)?.[1] ?? ''
    expect(description).toMatch(/\p{Script=Cyrillic}/u)
    expect(html).toContain('<meta name="robots" content="noindex"')
  })

  it('подписи @vue/repl заданы по-русски, а не остаются «Show Error» / «Auto Save»', () => {
    expect(app).toContain('showErrorText: \'Показать ошибку\'')
    expect(app).toContain('autoSaveText: \'Автосохранение\'')
    expect(app).toContain('codeTogglerText')
    expect(app).toContain('outputTogglerText')
  })

  it('в App.vue нет английских подписей интерфейса', () => {
    expect(app).not.toMatch(/\b(?:aria-label|title|label|placeholder)="[^"]*(?:Share|GitHub on|Open on|Playground|Submit|Cancel|Payment|Billing)/)
    expect(app).not.toContain('Open on GitHub')
    expect(app).toContain(':locale="ru"')
  })
})

it('adds Vue imports with setup before or after lang', () => {
  for (const tag of ['<script setup lang="ts">', '<script lang="ts" setup>']) {
    const code = `${tag}\nconst value = ref(false)\n</script>`
    expect(addVueImports(code)).toContain(`${tag}\nimport { ref } from 'vue'`)
  }
})
