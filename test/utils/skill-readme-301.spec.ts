import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

// Расхождения навыка и README из приёмки (bx-shef/b24-ui#301): путь CSS, имя плагина Vite, пакеты установки, иконки во Vue.
const read = (file: string) => readFileSync(resolve(process.cwd(), file), 'utf-8')
const skill = read('skills/b24-ui-nuxt/SKILL.md')

describe('навык b24-ui-nuxt и README: установка Vue', () => {
  it('main.ts импортирует тот CSS, который создаёт тот же пример', () => {
    const css = skill.match(/\/\* (src\/assets\/[\w/.-]+\.css) \*\//)?.[1]
    expect(css).toBe('src/assets/css/main.css')
    expect(skill).toContain(`import './${css!.replace(/^src\//, '')}'`)
    expect(skill).not.toContain('import \'./assets/main.css\'')
  })

  it('опция Inertia — у плагина под тем же именем, что в импорте', () => {
    const plugin = skill.match(/import (\w+) from '@bxshefby\/b24ui-nuxt\/vite'/)?.[1]
    expect(plugin).toBe('bitrix24UIPluginVite')
    expect(skill).toContain(`${plugin}({ router: 'inertia' })`)
    expect(skill).not.toMatch(/\bb24ui\(\{ router/)
  })

  it('README ставит те же пакеты, что документация: без @bitrix24/b24icons-vue', () => {
    const readme = read('README.md')
    const installs = readme.split('\n').filter(line => /^(?:pnpm add|yarn add|npm install|bun add) @bxshefby\/b24ui-nuxt/.test(line))
    expect(installs).toHaveLength(4)
    for (const line of installs) expect(line).toMatch(/@bxshefby\/b24ui-nuxt tailwindcss$/)
    expect(readme).not.toContain('@bitrix24/b24icons-vue')
    expect(read('docs/content/docs/1.getting-started/2.installation/2.vue.md')).toContain('@bxshefby/b24ui-nuxt tailwindcss')
  })

  it('иконки: навык различает пропсы b24-ui и @iconify/vue вне b24-ui, как MCP', () => {
    expect(skill).toMatch(/пропсов b24-ui[^\n]*подключает сам b24-ui[^\n]*@iconify\/vue[^\n]*addCollection/)
    expect(read('docs/server/utils/bx24Icons.ts')).toContain('@iconify/vue + addCollection(icons)')
  })
})
