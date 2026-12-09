import pkg from '../../../package.json' with { type: 'json' }
import { BX24_CATALOG_URL, BX24_COLLECTION_VERSION } from './bx24Icons'

/**
 * Общий контракт знаний семейства bx-shef (UI, JS SDK, Icons), версия 1:
 * https://b24-js-sdk.bx-shef.by/ai/knowledge-contract.v1.json — bx-shef/b24-ui#116.
 * Обязательны `product` и `version`; у элементов результатов поиска — `sourceUrl`; неприменимое поле отсутствует.
 */
export const UI_PRODUCT = 'b24-ui'
export const UI_VERSION: string = pkg.version
export const ICONS_VERSION: string = BX24_COLLECTION_VERSION
export const ICONS_CATALOG_URL = BX24_CATALOG_URL

/** Поля контракта для ответа инструмента про Bitrix24 UI. */
export const uiMeta = () => ({ product: UI_PRODUCT, version: UI_VERSION })

/**
 * Markdown страницы с полями контракта в frontmatter (`product`, `version`, `source_url`).
 * Нет frontmatter — он добавляется; уже есть — поля встают в его начало.
 */
export function withKnowledgeFrontmatter(markdown: string, sourceUrl: string): string {
  const lines = [
    `product: ${JSON.stringify(UI_PRODUCT)}`,
    `version: ${JSON.stringify(UI_VERSION)}`,
    `source_url: ${JSON.stringify(sourceUrl)}`
  ]
  const text = markdown.replace(/^\uFEFF/, '')
  if (text.startsWith('---\n')) {
    return `---\n${lines.join('\n')}\n${text.slice(4)}`
  }
  return `---\n${lines.join('\n')}\n---\n\n${text}`
}

/** Страница иконки в каталоге: есть в sitemap и читается без JS (b24-ui#259). */
const iconSourceUrl = (name: string) => `${ICONS_CATALOG_URL}/icons/${name.replace(/^i-bx24-/, '')}`

/** Результат `searchBx24Icons` с полями контракта: у каждой иконки `sourceUrl` — карточка в каталоге. */
export function withIconsKnowledge<T extends { icons: { name: string }[] }>(result: T) {
  return {
    product: UI_PRODUCT,
    version: UI_VERSION,
    iconVersion: ICONS_VERSION,
    ...result,
    icons: result.icons.map(icon => ({ ...icon, sourceUrl: iconSourceUrl(icon.name), iconVersion: ICONS_VERSION }))
  }
}

/** Результат `getBx24Icon` с полями контракта. У скрытой иконки страницы в каталоге нет — `sourceUrl` не отдаём. */
export function withIconKnowledge<T extends { name: string, hidden?: boolean }>(icon: T) {
  return {
    product: UI_PRODUCT,
    version: UI_VERSION,
    iconVersion: ICONS_VERSION,
    ...(icon.hidden ? {} : { sourceUrl: iconSourceUrl(icon.name) }),
    ...icon
  }
}

export interface DocPageRow { title?: string | null, description?: string | null, path: string, keywords?: string[] | null }

/** Ответ `b24-ui-search-documentation`: поля контракта и `sourceUrl` у каждой страницы (`url` — прежнее поле). */
export function docSearchResult(pages: DocPageRow[], options: { baseUrl: string, canonicalUrl: string, search?: string, path?: (path: string) => string, limit?: number }) {
  const slash = options.path ?? ((path: string) => (path.endsWith('/') ? path : `${path}/`))
  let found = pages

  if (options.search) {
    // Как у nuxt/ui: каждое слово запроса должно найтись в заголовке, пути или описании — и в ключевых
    // словах страницы: страницы на русском, а агент спрашивает по-английски (#300). «ё» = «е».
    const fold = (text: string) => text.toLowerCase().replace(/ё/g, 'е')
    const terms = fold(options.search).split(/\s+/).filter(Boolean)
    found = pages.filter((page) => {
      const haystack = fold(`${page.title ?? ''} ${options.baseUrl}${slash(page.path)} ${page.description ?? ''} ${(page.keywords ?? []).join(' ')}`)
      return terms.every(term => haystack.includes(term))
    })
  }

  const results = found.map((page) => {
    const url = `${options.canonicalUrl}${options.baseUrl}${slash(page.path)}`
    return { title: page.title, description: page.description, path: `${options.baseUrl}${slash(page.path)}`, url, sourceUrl: url }
  })

  const sorted = results.sort((a, b) => a.path.localeCompare(b.path))
  // Ответ без фильтра — около 70 КБ: агент тратит контекст на весь список (#322). Предел и честный остаток.
  const shown = options.limit !== undefined ? sorted.slice(0, Math.max(0, options.limit)) : sorted
  const omitted = sorted.length - shown.length
  return {
    ...uiMeta(),
    pages: shown,
    total: results.length,
    ...(omitted > 0 && { omitted, hint: `${omitted} more pages not shown. Narrow with \`search\` or \`section\`, or raise \`limit\`.` })
  }
}

/** Заглушка «страницы нет» маршрута /raw/…md: тот же frontmatter, что у неё (bx-shef/b24-ui#300). */
export const NOT_FOUND_FRONTMATTER = '---\ntitle: Not Found\n---\n'

/** Markdown — заглушка «страницы нет», а не страница. */
export const isNotFoundMarkdown = (md: string) => md.startsWith(NOT_FOUND_FRONTMATTER)

/** Путь страницы документации из аргумента инструмента: `/docs/…` (с префиксом сайта или без), без `..` и `//`. */
export function isDocPath(path: string, baseUrl = ''): boolean {
  const rest = baseUrl && path.startsWith(`${baseUrl}/`) ? path.slice(baseUrl.length) : path
  return /^\/docs\/[\w\-./]{1,200}$/.test(rest) && !rest.includes('..') && !rest.includes('//')
}
