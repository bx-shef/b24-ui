/**
 * Иконки bx24 для MCP (`b24-ui-search-icons`, `b24-ui-get-icon`) — bx-shef/b24-ui#75.
 *
 * Поиск — `createSearch()` из `@bxshefby/icons-json/search`, тот же, что в каталоге
 * https://b24-icons.bx-shef.by: русские и английские ключевые слова, темы, старые имена компонентов
 * `@bitrix24/b24icons-vue` (`CheckLIcon`). Своей копии поиска здесь нет намеренно (решение владельца:
 * MCP иконок — только в b24-ui, поиск один на двоих с каталогом).
 */
import { createSearch, preferredName } from '@bxshefby/icons-json/search'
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

const groups = (index as Bx24SearchIndex).groups

/** Наборы и темы коллекции: неизвестное значение фильтра — ошибка, а не пустой ответ (#300). */
export const BX24_SETS: readonly string[] = [...new Set(groups.flatMap(g => g.variants.map(v => v.set)))].sort()
export const BX24_THEMES: readonly string[] = [...new Set(groups.flatMap(g => g.themes))].sort()

/** Текст ошибки для неизвестного `set` или `theme`, или null. */
export function bx24FilterError(options: { set?: string, theme?: string }): string | null {
  if (options.set && !BX24_SETS.includes(options.set)) return `Unknown set ${JSON.stringify(options.set.slice(0, 50))}. Known sets: ${BX24_SETS.join(', ')}.`
  if (options.theme && !BX24_THEMES.includes(options.theme)) return `Unknown theme ${JSON.stringify(options.theme.slice(0, 50))}. Known themes: ${BX24_THEMES.join(', ')}.`
  return null
}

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
  if (parent && icons.icons[parent]) return parent
  return legacyIconName(short)
}

/**
 * Старое имя компонента `@bitrix24/b24icons-vue` (`TrashcanIcon`, `main/TrashcanIcon` или полный путь) →
 * имя в коллекции: поиск его знает, значит, и `b24-ui-get-icon` должен (#300). Набор из пути — предпочтительный.
 */
function legacyIconName(name: string): string | null {
  // Только форма имени компонента: `[@bitrix24/b24icons-vue/][набор/]ИмяIcon` — иначе это не старое имя (#343)
  const match = /^(?:@bitrix24\/b24icons-vue\/)?(?:([a-z0-9-]{1,40})\/)?([A-Z][A-Za-z0-9]{0,80}Icon)$/.exec(name)
  if (!match) return null
  const [, set, component] = match as unknown as [string, string | undefined, string]
  const path = set ? `${set}/${component}` : component
  const group = groups.find(g => g.legacy.some(l => l === path || l.split('/').pop() === component))
  if (!group) return null
  const exact = group.legacy.find(l => l === path || (!set && l.split('/').pop() === component))
  const legacySet = exact?.split('/')[0] ?? set
  const name2 = preferredName(group, legacySet && group.variants.some(v => v.set === legacySet) ? legacySet : undefined)
  return icons.icons[name2] ? name2 : null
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
    // старое имя иконки — с префиксом коллекции, старый компонент b24icons-vue — без пути пакета (#343)
    ...(asked !== short ? { renamedFrom: asked.endsWith('Icon') ? asked.replace(/^@bitrix24\/b24icons-vue\//, '') : `i-bx24-${asked}` } : {}),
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
      vueLocal: `import { addIcon } from '@iconify/vue'\naddIcon('bx24:${short}', ${JSON.stringify({ width, height, left: icon.left, top: icon.top, body: icon.body }).replaceAll('<', '\\u003c')})`,
      vue: `<Icon icon="bx24:${short}" /> <!-- @iconify/vue + addCollection(icons) из @bxshefby/icons-json -->`,
      react: `<Icon icon="bx24:${short}" /> {/* @iconify/react + addCollection(icons) */}`
    }
  }
}
