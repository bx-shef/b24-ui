import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { useEvent } from 'nitropack/runtime'
import { z } from 'zod'
import { docSearchResult } from '../../utils/knowledge'
import { queryCollection } from '@nuxt/content/server'
import { withTrailingSlash } from 'ufo'
import { mcpCache, strictInput } from '~~/server/utils/mcpInput'

export default defineMcpTool({
  title: 'Search Documentation',
  description: 'Search documentation pages by title, path, description and keywords (English and Russian), or by section. Page text is not searched: for a component, prefer `b24-ui-search-components`. Without `search` returns up to `limit` pages (default 50) and says how many are not shown.',
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  inputSchema: strictInput({
    search: z.string().max(200).optional().describe('Search terms to filter pages by title, path, description or keywords. Every term has to match.'),
    section: z.string().optional().describe('Filter by documentation section (e.g., "getting-started", "components", "composables")'),
    limit: z.number().int().min(1).max(500).optional().describe('Maximum number of pages (default: 50)')
  }),
  inputExamples: [
    {},
    { section: 'getting-started' },
    { search: 'installation' },
    { search: 'color', section: 'getting-started' }
  ],
  cache: mcpCache('30m'),
  async handler({ search, section, limit }) {
    const event = useEvent()
    const config = useRuntimeConfig()

    let query = queryCollection(event, 'docs')
      .where('extension', '=', 'md')
      .select('title', 'description', 'path', 'keywords')

    if (section) {
      query = query.where('path', 'LIKE', `/docs/${section}/%`)
    }

    const pages = await query.all()

    return docSearchResult(pages, { baseUrl: config.public.baseUrl, canonicalUrl: config.public.canonicalUrl, search, path: withTrailingSlash, limit: limit ?? 50 })
  }
})
