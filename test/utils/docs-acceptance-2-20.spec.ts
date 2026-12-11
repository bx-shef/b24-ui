import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Приёмка 2.20.0: две поломки, найденные на проде.
const read = (file: string) => readFileSync(resolve(__dirname, '../..', file), 'utf8')

describe('переключатель Nuxt/Vue гидрируется без расхождения', () => {
  // Сайт пререндерится с фреймворком по умолчанию, выбор Vue лежит в cookie. Привязка переключателя прямо к
  // cookie давала «Hydration completed but contains mismatches» на каждой странице с переключателем.
  const source = read('docs/app/components/FrameworkTabs.vue')

  it('Выбор получает значение сервера из payload, cookie — после монтирования', () => {
    expect(source).toMatch(/useState\(`framework-tabs-\$\{useId\(\)\}`, \(\) => framework\.value\)/)
    expect(source).toMatch(/onMounted\(\(\) => \{\s*local\.value = framework\.value/)
    expect(source).toContain(':model-value="value"')
    expect(source).toContain('props.modelValue ?? local.value')
    expect(source).not.toContain('v-model="framework"')
  })

  it('пункт `active` считается от того же значения, что и выбранного фреймворка', () => {
    expect(source).toContain(':items="items"')
    expect(source).toMatch(/active: item\.value === value\.value/)
  })
})

describe('/raw/<страница>.md для страниц-коллекций YAML', () => {
  // /templates/, /vibecoding/ — страницы без тела Markdown: transformMDC падал, сайт отдавал 500
  const source = read('docs/server/routes/raw/[...slug].md.get.ts')

  it('страница без тела отвечает Markdown до transformMDC', () => {
    const guard = source.indexOf('if (!Array.isArray(page.body?.value) || !page.body.value.length)')
    const transform = source.indexOf('await transformMDC(')
    expect(guard).toBeGreaterThan(-1)
    expect(transform).toBeGreaterThan(guard)
  })
})
