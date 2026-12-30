import { createRequire } from 'node:module'
import { describe, it, expect } from 'vitest'
import { BX24_COLLECTION_VERSION, getBx24Icon, searchBx24Icons } from '../../docs/server/utils/bx24Icons'

const require = createRequire(import.meta.url)
const installed = (require('@bxshefby/icons-json/package.json') as { version: string }).version

describe('MCP иконок: collectionVersion', () => {
  it('версия — установленного @bxshefby/icons-json', () => {
    expect(BX24_COLLECTION_VERSION).toBe(installed)
    expect(BX24_COLLECTION_VERSION).toMatch(/^\d+\.\d+\.\d+/)
  })

  it('b24-ui-search-icons отдаёт collectionVersion', () => {
    expect(searchBx24Icons('trash').collectionVersion).toBe(installed)
  })

  it('b24-ui-get-icon отдаёт collectionVersion', () => {
    const name = searchBx24Icons('trash').icons[0]!.name
    expect(getBx24Icon(name)!.collectionVersion).toBe(installed)
  })

  it('даёт готовые данные одной иконки без импорта коллекции в приложение', () => {
    const item = getBx24Icon('i-bx24-outline-circle-plus')!
    const prefix = 'import { addIcon } from \'@iconify/vue\'\naddIcon(\'bx24:outline-circle-plus\', '
    expect(item.usage.vueLocal.startsWith(prefix)).toBe(true)
    const data = JSON.parse(item.usage.vueLocal.slice(prefix.length, -1))
    expect(data.body.length).toBeGreaterThan(0)
    expect(getBx24Icon('specialized-none')!.usage.vueLocal).not.toContain('"hidden"')
    expect(item.svg).toContain(data.body)
    expect(item.svg).toContain(`width="${data.width}" height="${data.height}"`)
  })

  it('версия — 0.7.2 или новее (размер social-github, bx-shef/b24-icons#161)', () => {
    const [major, minor, patch] = installed.split('.').map(Number) as [number, number, number]
    expect(major * 1e6 + minor * 1e3 + patch).toBeGreaterThanOrEqual(7002)
  })

  it('0.7.1: вставка строк и столбцов находится по-русски (#349)', () => {
    const names = (query: string) => searchBx24Icons(query, { limit: 10 }).icons.flatMap(i => [i.name, ...i.variants.map(v => v.name)])
    expect(names('вставить строку выше')).toContain('i-bx24-outline-insert-row-above')
    expect(names('колонка справа')).toContain('i-bx24-outline-insert-column-right')
  })

  it('поиск по «dots» отдаёт новое имя i-bx24-button-dots, не алиас', () => {
    const names = searchBx24Icons('dots', { limit: 50 }).icons.flatMap(i => [i.name, ...i.variants.map(v => v.name)])
    expect(names).toContain('i-bx24-button-dots')
    expect(names).not.toContain('i-bx24-button-dots-black')
  })

  it('старое имя ведёт к новой иконке с пометкой renamedFrom', () => {
    const icon = getBx24Icon('i-bx24-button-dots-black')!
    expect(icon.name).toBe('i-bx24-button-dots')
    expect(icon.renamedFrom).toBe('i-bx24-button-dots-black')
    expect(icon.svg).toBe(getBx24Icon('button-dots')!.svg)
    expect(getBx24Icon('button-dots')).not.toHaveProperty('renamedFrom')
    expect(getBx24Icon('i-bx24-outline-no-such-icon')).toBeNull()
  })
  it('catalog — страница иконки /icons/<имя> (b24-ui#259)', () => {
    expect(getBx24Icon('outline-check-l')!.catalog).toBe('https://b24-icons.bx-shef.by/icons/outline-check-l')
  })

  it('скрытая иконка — hidden без ссылки на каталог (b24-ui#259)', () => {
    const icon = getBx24Icon('specialized-none')!
    expect(icon.hidden).toBe(true)
    expect(icon).not.toHaveProperty('catalog')
    expect(icon.svg).toContain('<svg')
    expect(getBx24Icon('outline-check-l')).not.toHaveProperty('hidden')
  })
})
