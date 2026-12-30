import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { useEvent } from 'nitropack/runtime'
import { z } from 'zod'
import { queryCollection } from '@nuxt/content/server'
import { withTrailingSlash } from 'ufo'
import { mcpCache, strictInput } from '~~/server/utils/mcpInput'

export default defineMcpTool({
  title: 'Search Components',
  description: 'Search components by name, category, or intent. Matches alternate names from other ecosystems (e.g. "segmented control" finds FieldGroup, "combobox" finds InputMenu, "dialog" finds Modal). Results are ranked by relevance. Returns up to `limit` components (default 50) and says how many are not shown.',
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  inputSchema: strictInput({
    category: z.string().optional().describe('Exact category: layout, form, element, navigation, data, filter, overlay, dashboard, page, chat, content, editor, color-mode, i18n or deprecated'),
    search: z.string().max(200).optional().describe('Search term to filter components by name, description, or intent (alternate names like "segmented control" are matched)'),
    limit: z.number().int().min(1).max(500).optional().describe('Maximum number of components (default: 50)')
  }),
  inputExamples: [
    { category: 'layout' },
    { search: 'table' },
    { search: 'segmented control' },
    { category: 'form', search: 'input' }
  ],
  cache: mcpCache('30m'),
  async handler({ category, search, limit }) {
    const event = useEvent()
    const config = useRuntimeConfig()

    let query = queryCollection(event, 'docs')
      .where('path', 'LIKE', '/docs/components/%')
      .where('extension', '=', 'md')
      .where('index', 'IS NULL')
      .select('id', 'title', 'description', 'path', 'category', 'keywords', 'links')

    if (category) {
      query = query.where('category', '=', category)
    }

    const components = await query.all()

    let results = components.map(component => ({
      name: component.path.split('/').pop(),
      title: component.title,
      description: component.description,
      category: component.category,
      keywords: component.keywords ?? undefined,
      path: `${config.public.baseUrl}${withTrailingSlash(component.path)}`,
      url: `${config.public.canonicalUrl}${config.public.baseUrl}${withTrailingSlash(component.path)}`,
      links: component.links
    }))

    if (search?.trim()) {
      results = results
        .map(component => ({ component, score: scoreComponent(component, search) }))
        .filter(({ score }) => score > 0)
        .sort((a, b) => b.score - a.score || (a.component.name || '').localeCompare(b.component.name || ''))
        .map(({ component }) => component)
    } else {
      results.sort((a, b) => (a.name || '').localeCompare(b.name || ''))
    }

    // Без фильтра ответ был 123 КБ (#322): предел и честный остаток
    const shown = results.slice(0, limit ?? 50)
    const omitted = results.length - shown.length

    return {
      components: shown,
      total: results.length,
      ...(omitted > 0 && { omitted, hint: `${omitted} more components not shown. Narrow with \`search\` or \`category\`, or raise \`limit\`.` }),
      filters: { category, search }
    }
  }
})
