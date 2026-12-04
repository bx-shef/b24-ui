/**
 * Чистая логика удобства сайта (bx-shef/b24-ui#79): отзыв под статьёй и подсказка пустого поиска.
 * Без Nuxt-рантайма: компоненты только вызывают эти функции, тест — test/utils/docs-usability.spec.ts.
 */

/** Цель Яндекс Метрики с отзывом о странице. */
export const FEEDBACK_GOAL = 'Page Feedback'

/** Страница, где собрано подключение MCP (подсказка пустого поиска, когда чат выключен). */
export const MCP_PAGE = '/docs/getting-started/ai/mcp/'

/** Главные разделы для страницы «404». */
export const NOT_FOUND_LINKS = [
  { label: 'Начало работы', to: '/docs/getting-started/' },
  { label: 'Компоненты', to: '/docs/components/' },
  { label: 'Шаблоны', to: '/templates/' }
] as const

export type FeedbackValue = 'yes' | 'no'

export function isFeedbackValue(value: unknown): value is FeedbackValue {
  return value === 'yes' || value === 'no'
}

/**
 * Путь страницы для цели: без строки запроса и якоря (в них бывают поисковые слова и чужие метки),
 * с ведущей косой чертой, не длиннее 200 знаков.
 */
export function feedbackPage(path: string): string {
  const clean = String(path ?? '').split(/[?#]/)[0] ?? ''
  const rooted = clean.startsWith('/') ? clean : `/${clean}`

  return rooted.slice(0, 200)
}

/** Параметры цели: путь и ответ, больше ничего (текста отзыва нет). */
export function feedbackProps(path: string, value: FeedbackValue): { page: string, value: FeedbackValue } {
  return { page: feedbackPage(path), value }
}

export type SearchEmptyAction = 'chat' | 'mcp'

/** Что предложить, когда поиск ничего не нашёл: чат, если он включён, иначе страницу MCP. */
export function searchEmptyAction(chatEnabled: boolean): SearchEmptyAction {
  return chatEnabled ? 'chat' : 'mcp'
}
