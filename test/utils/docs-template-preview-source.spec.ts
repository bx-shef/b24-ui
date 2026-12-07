import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { globSync } from 'tinyglobby'
import { previewExamples, templatePreviewContent } from '../../docs/server/data/templatePreview'

/**
 * Один источник на шаблон (решение владельца 07.12.2026, bx-shef/b24-ui#254): живые примеры закрытого
 * предпросмотра /templates/preview/<id>/ — страницы самого шаблона. В документации нет компонентов, текстов
 * и картинок примеров: предпросмотр ведёт на демо и на исходник страницы на закреплённой ревизии каталога.
 *
 * Тест краснеет, если копия примера вернулась в docs (компонент, фраза, картинка) или если пример
 * показывается без ссылки на страницу в каталоге (то есть раньше, чем ревизия шаблона её содержит).
 */

const root = process.cwd()
const read = (path: string) => readFileSync(resolve(root, path), 'utf-8')

const LEGACY_COMPONENTS = ['PreviewCampaignCatalog', 'PreviewComparisonExample', 'PreviewExamplePrompt']
const LEGACY_PHRASES = ['Ремонт с понятной сметой', 'Комната до и после ремонта', 'renovation-calculator', 'Показать после', 'BYN/м²']
const LEGACY_FILES = [
  'docs/server/data/landingCampaignExample.ts',
  'docs/public/assets/templates/preview/room-before.webp',
  'docs/public/assets/templates/preview/room-after.webp'
]

const SITE = globSync(['docs/app/**/*.{vue,ts}', 'docs/shared/**/*.ts', 'docs/content/**/*.{md,yml}'], {
  cwd: root,
  ignore: ['docs/app/components/content/examples/**']
})

describe('предпросмотр шаблона: примеры живут в шаблоне', () => {
  it('файлы сайта найдены (проверка не пустая)', () => {
    expect(SITE).toContain('docs/app/pages/template-preview.vue')
  })

  it('компонентов-копий примеров нет', () => {
    for (const name of LEGACY_COMPONENTS) {
      expect(existsSync(resolve(root, `docs/app/components/${name}.vue`)), name).toBe(false)
      for (const file of SITE) expect(read(file), `${file}: ${name}`).not.toContain(name)
    }
  })

  it('текстов и разметки примеров в сайте нет', () => {
    for (const file of SITE) {
      const text = read(file)
      for (const phrase of LEGACY_PHRASES) expect(text, `${file}: «${phrase}»`).not.toContain(phrase)
    }
  })

  it('данных и картинок примеров в docs нет', () => {
    for (const file of LEGACY_FILES) expect(existsSync(resolve(root, file)), file).toBe(false)
    expect(globSync(['docs/{public,server}/**/room-*'], { cwd: root })).toEqual([])
  })

  it('пример описан маршрутом и файлом страницы шаблона', () => {
    const examples = Object.values(templatePreviewContent).flatMap(item => item.examples)
    expect(examples.length).toBeGreaterThan(0)
    for (const example of examples) {
      expect(example.path).toMatch(/^\/[a-z0-9-]+$/)
      expect(example.file).toMatch(/^app\/pages\/[a-z0-9-]+\.vue$/)
    }
  })

  const example = { path: '/renovation', file: 'app/pages/renovation.vue', title: 'Пример', description: 'Описание' }
  const item = {
    repository: 'bx-shef/b24-ui-template-landing',
    revision: '0123456789abcdef0123456789abcdef01234567',
    links: [{ to: 'https://landing.templates.bx-shef.by/offers' }]
  }

  it('без ссылки на страницу в каталоге пример не показывается', () => {
    expect(previewExamples(item, [example])).toEqual([])
  })

  it('со ссылкой — демо и исходник страницы на ревизии каталога', () => {
    const withLink = { ...item, links: [...item.links, { to: 'https://landing.templates.bx-shef.by/renovation' }] }
    expect(previewExamples(withLink, [example])).toEqual([{
      title: 'Пример',
      description: 'Описание',
      href: 'https://landing.templates.bx-shef.by/renovation',
      source: 'https://github.com/bx-shef/b24-ui-template-landing/tree/0123456789abcdef0123456789abcdef01234567/app/pages/renovation.vue'
    }])
  })
})
