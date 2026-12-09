import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { createError } from 'h3'
import { z } from 'zod'
import { bx24FilterError, searchBx24Icons } from '../../utils/bx24Icons'
import { withIconsKnowledge } from '../../utils/knowledge'
import { mcpCache, strictInput } from '~~/server/utils/mcpInput'

// Форк: коллекция bx24 (bx-shef/b24-icons), а не Iconify API, как у nuxt/ui — bx24 там нет. bx-shef/b24-ui#75.
export default defineMcpTool({
  title: 'Search Icons',
  description: 'Search Bitrix24 icons (Iconify collection `bx24`, catalog https://b24-icons.bx-shef.by). Understands Russian and English words ("корзина", "trash"), themes and old `@bitrix24/b24icons-vue` component names ("CheckLIcon"). Returns icon groups: `name` in the `i-bx24-{set}-{name}` format used by `icon` props, a `preview` image URL, all `variants` (sets and sizes), themes and the old component names. Use `b24-ui-get-icon` for the SVG and usage snippets.',
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  inputSchema: strictInput({
    search: z.string().max(200).optional().describe('Search term in Russian or English, or an old component name (e.g. "корзина", "arrow down", "CheckLIcon"). Same name as in the other search tools.'),
    query: z.string().max(200).optional().describe('Synonym of `search`, kept for older clients.'),
    limit: z.number().int().min(1).max(200).optional().describe('Maximum number of icon groups (default: 32)'),
    set: z.string().optional().describe('Only icons that have a variant in this set: outline, solid, main, actions, crm, editor, file-type, social, common-service, … An unknown set is an error listing the known ones.'),
    theme: z.string().optional().describe('Only icons in this catalog theme (exact Russian title, e.g. "Стрелки и навигация"). An unknown theme is an error listing the known ones.')
  }),
  inputExamples: [
    { search: 'корзина' },
    { search: 'arrow', limit: 10 },
    { search: 'CheckLIcon' }
  ],
  cache: mcpCache('1h'),
  handler({ search, query, limit, set, theme }) {
    // Одно имя параметра поиска у всех инструментов — `search`; `query` остаётся синонимом (#322)
    const term = (search ?? query ?? '').trim()
    if (!term) throw createError({ status: 400, message: 'Pass `search` (the search term).' })
    // Неизвестный набор или тема — ошибка со списком допустимых, а не пустой ответ (#300)
    const error = bx24FilterError({ set, theme })
    if (error) throw createError({ status: 400, message: error })
    return withIconsKnowledge(searchBx24Icons(term, { limit, set, theme }))
  }
})
