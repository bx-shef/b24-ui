import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import * as campaign from '../../docs/server/data/landingCampaignExample'
import { templatePreviewContent } from '../../docs/server/data/templatePreview'

// Закрытый предпросмотр шаблона (/templates/preview/<id>/): всё, что видно только после PIN, отдаёт сервер.
// Код из docs/app и docs/shared едет в общедоступные чанки /_nuxt/*.js, файлы docs/public — по прямому
// адресу; ни там, ни там содержимого предпросмотра быть не должно.
const root = resolve(__dirname, '../..')

function files(dir: string): string[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? files(path) : [path]
  })
}

function strings(value: unknown): string[] {
  if (typeof value === 'string') return value.split('\n\n')
  if (Array.isArray(value)) return value.flatMap(strings)
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings)
  return []
}

// Заголовки примеров — явно: тест должен краснеть, даже если тексты снова вписать прямо в компонент.
const sentinels = ['Ремонт с понятной сметой', 'Комната до и после ремонта']
const secret = [...new Set([...sentinels, ...strings(campaign), ...strings(templatePreviewContent)])]
  // Фразы, а не отдельные слова и SHA: «Обновить» и ревизия демо есть и в публичном каталоге.
  .filter(text => text.length >= 8 && /\s/.test(text.trim()))

const client = [
  ...files(join(root, 'docs/app')),
  ...files(join(root, 'docs/shared')),
  ...files(join(root, 'docs/content'))
].filter(file => /\.(?:vue|ts|js|mjs|md|yml|yaml|json)$/.test(file))

describe('docs: template preview content stays behind the PIN', () => {
  it('collects the protected texts', () => {
    expect(secret.length).toBeGreaterThan(20)
    expect(client.length).toBeGreaterThan(20)
  })

  it.each(secret)('client code does not contain «%s»', (text) => {
    const hits = client.filter(file => readFileSync(file, 'utf-8').includes(text))
    expect(hits.map(file => file.slice(root.length + 1))).toEqual([])
  })

  it('serves preview images only through the gated route, never from docs/public', () => {
    const images = [
      ...Object.values(templatePreviewContent).flatMap(item => [item.desktop, item.mobile]),
      campaign.comparisonCopy.before.src,
      campaign.comparisonCopy.after.src
    ]
    const route = '/api/template-preview/asset/'
    for (const src of images) expect(src.startsWith(route)).toBe(true)

    const names = images.map(src => src.slice(route.length))
    const handler = readFileSync(join(root, 'docs/server/api/template-preview/asset/[name].get.ts'), 'utf-8')
    for (const name of names) {
      expect(handler).toContain(`'${name}'`)
      expect(existsSync(join(root, 'docs/server/assets/template-preview', name))).toBe(true)
    }
    expect(handler).toMatch(/templatePreviewPin\(event\)/)
    expect(handler).toMatch(/session\.data\.unlocked/)

    const published = files(join(root, 'docs/public')).map(file => basename(file))
    expect(published.filter(file => names.includes(file))).toEqual([])
  })
})
