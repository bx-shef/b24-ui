import { readFileSync, readdirSync } from 'node:fs'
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

// Пункты 6–8 той же приёмки: один раздел о шаблонах, одно число компонентов, цветовая схема и для Vue.
describe('навык b24-ui-nuxt: без противоречий (#301, п. 6–8)', () => {
  const conventions = read('skills/b24-ui-nuxt/references/guidelines/conventions.md')

  it('о шаблонах — один раздел в SKILL.md, со ссылкой на /vibecoding/; conventions не перечисляет шаблоны сам', () => {
    expect(skill.split('\n').filter(line => /^## .*[Шш]аблон/.test(line))).toEqual(['## Шаблоны проектов'])
    expect(skill).toContain('https://b24-ui.bx-shef.by/vibecoding/')
    expect(conventions).not.toMatch(/git clone https:\/\/github\.com\/[\w-]+\/[\w-]*template/)
  })

  it('число компонентов везде одно и не больше настоящего (навык, документация, llms.txt, /raw)', () => {
    const roots = ['skills', 'docs/content', 'docs/app', 'docs/server', 'docs/shared']
    const files = ['README.md', 'docs/nuxt.config.ts', ...roots.flatMap(dir => readdirSync(resolve(process.cwd(), dir), { recursive: true, encoding: 'utf-8' })
      .filter(f => /\.(?:md|json|ts|vue|yml)$/.test(f))
      .map(f => `${dir}/${f}`))]
    const counts = new Set(files.flatMap(f => [...read(f).matchAll(/(\d{2,3})\+ [^.\n]{0,45}?компонент/g)].map(m => Number(m[1]))))
    expect(counts.size).toBe(1)
    const components = readdirSync(resolve(process.cwd(), 'src/runtime/components')).filter(f => f.endsWith('.vue')).length
    expect([...counts][0]).toBeLessThanOrEqual(components)
  })

  it('цветовая схема: и в Nuxt, и во Vue выбор пишется в preference — value только для чтения', () => {
    expect(read('src/runtime/composables/color-mode/useColorMode.ts')).not.toMatch(/set value\(/)
    expect(conventions).toContain('import { useColorMode } from \'@bxshefby/b24ui-nuxt/composables\'')
    expect(conventions.match(/colorMode\.preference = v/g)).toHaveLength(2)
    for (const doc of [conventions, read('docs/content/docs/1.getting-started/6.integrations/3.color-mode/2.vue.md')]) {
      expect(doc).not.toMatch(/colorMode\.value =[^=]/)
    }
  })
})
