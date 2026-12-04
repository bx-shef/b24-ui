/**
 * Иконки bx24 для MCP (`b24-ui-search-icons`, `b24-ui-get-icon`) — bx-shef/b24-ui#75.
 *
 * Поиск — `createSearch()` из `@bxshefby/icons-json/search`, тот же, что в каталоге
 * https://b24-icons.bx-shef.by: русские и английские ключевые слова, темы, старые имена компонентов
 * `@bitrix24/b24icons-vue` (`CheckLIcon`). Своей копии поиска здесь нет намеренно (решение владельца:
 * MCP иконок — только в b24-ui, поиск один на двоих с каталогом).
 */
import { createSearch } from '@bxshefby/icons-json/search'
import type { Bx24SearchIndex, Bx24SearchResult } from '@bxshefby/icons-json/search'
import index from '@bxshefby/icons-json/search.json'
import { icons } from '@bxshefby/icons-json'
import info from '@bxshefby/icons-json/info.json'

export const BX24_CATALOG_URL = 'https://b24-icons.bx-shef.by'

/** Версия установленного `@bxshefby/icons-json` (из его `info.json`, читается один раз при загрузке модуля). */
export const BX24_COLLECTION_VERSION: string = (info as { version: string }).version

const search = createSearch(index as Bx24SearchIndex)

export interface Bx24IconHit {
  /** Имя для `icon` / `<B24Icon name>`: `i-bx24-outline-check-l` */
  name: string
  /** Картинка из каталога */
  preview: string
  /** Все варианты группы: стили (наборы) и размеры */
  variants: { name: string, set: string, size: string }[]
  themes: string[]
  /** Старые компоненты `@bitrix24/b24icons-vue/<set>/<Component>` */
  legacy: string[]
}

const toHit = (r: Bx24SearchResult): Bx24IconHit => ({
  name: `i-bx24-${r.name}`,
  preview: `${BX24_CATALOG_URL}/svg/${r.name}.svg`,
  variants: r.variants.map(v => ({ name: `i-bx24-${v.name}`, set: v.set, size: v.size })),
  themes: r.themes,
  legacy: r.legacy.map(l => `@bitrix24/b24icons-vue/${l}`)
})

export function searchBx24Icons(query: string, options: { limit?: number, set?: string, theme?: string } = {}) {
  const { total, results } = search(query, { limit: options.limit ?? 32, set: options.set, theme: options.theme })
  return { query, collectionVersion: BX24_COLLECTION_VERSION, total, icons: results.map(toHit) }
}

/**
 * `i-bx24-x`, `bx24:x` или `x` → имя в коллекции (`x`), или null. Старое имя (алиас Iconify, #171:
 * `button-dots-black` → `button-dots`) ведёт к новому: в каталоге и поиске его нет, рисует оно то же.
 */
export function bx24IconName(name: string): string | null {
  const short = name.trim().replace(/^i-bx24-|^bx24:/, '')
  if (icons.icons[short]) return short
  const parent = (icons.aliases?.[short] as { parent?: string } | undefined)?.parent
  return parent && icons.icons[parent] ? parent : null
}

/** SVG иконки (размер — из коллекции, цвет — currentColor) и примеры использования. */
export function getBx24Icon(name: string) {
  const short = bx24IconName(name)
  if (!short) return null
  const icon = icons.icons[short]! as typeof icons.icons[string] & { hidden?: boolean }
  const width = icon.width ?? icons.width ?? 16
  const height = icon.height ?? icons.height ?? 16
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${icon.left ?? 0} ${icon.top ?? 0} ${width} ${height}">${icon.body}</svg>`
  const group = search(short, { limit: 1 }).results[0]
  const asked = name.trim().replace(/^i-bx24-|^bx24:/, '')
  return {
    collectionVersion: BX24_COLLECTION_VERSION,
    name: `i-bx24-${short}`,
    ...(asked !== short ? { renamedFrom: `i-bx24-${asked}` } : {}),
    iconify: `bx24:${short}`,
    preview: `${BX24_CATALOG_URL}/svg/${short}.svg`,
    // Страница иконки есть в sitemap и читается без JS (b24-icons#99). У скрытой иконки страницы нет — без ссылки, с пометкой.
    ...(icon.hidden
      ? { hidden: true, note: 'Hidden in the catalog (kept for old names and legacy components): no catalog page; prefer a visible icon from b24-ui-search-icons.' }
      : { catalog: `${BX24_CATALOG_URL}/icons/${short}` }) as { hidden?: true, note?: string, catalog?: string },
    svg,
    variants: group?.variants.map(v => `i-bx24-${v.name}`) ?? [],
    usage: {
      // строковые иконки в пропах b24-ui — с 2.17.0
      b24ui: `<B24Button icon="i-bx24-${short}" /> <!-- строковый icon: с b24-ui 2.17.0 -->`,
      nuxtIcon: `<Icon name="i-bx24-${short}" />`,
      vue: `<Icon icon="bx24:${short}" /> <!-- @iconify/vue + addCollection(icons) из @bxshefby/icons-json -->`,
      react: `<Icon icon="bx24:${short}" /> {/* @iconify/react + addCollection(icons) */}`
    }
  }
}
