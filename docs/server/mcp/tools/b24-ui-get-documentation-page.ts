import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { createError } from 'h3'
import { z } from 'zod'
import { isDocPath, isNotFoundMarkdown, withKnowledgeFrontmatter } from '../../utils/knowledge'
import { withTrailingSlash, withoutTrailingSlash } from 'ufo'
import { mcpCache, strictInput } from '~~/server/utils/mcpInput'

export default defineMcpTool({
  title: 'Get Documentation Page',
  description: 'Returns the Markdown content of one documentation page by its URL path, as found in the `path` field of `b24-ui-search-documentation`. Pass `headings` to return only the named h2 sections and reduce response size. The result is the Markdown string only, headed by a short frontmatter (title, description, canonical URL and the knowledge-contract fields `product`, `version`, `source_url`). For a component, `b24-ui-get-component` returns the same content with metadata. A path with no page is a 404 error; find paths with `b24-ui-search-documentation`.',
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  inputSchema: strictInput({
    /** @memo fix `/b24ui` if you need */
    path: z.string().describe('The path to the content page (e.g., /b24ui/docs/components/button/)'),
    headings: z.array(z.string()).optional().describe('Specific h2 heading titles to extract (e.g., ["Usage", "API"]). If omitted, returns full page.')
  }),
  inputExamples: [
    { path: '/b24ui/docs/components/button/', headings: ['Usage', 'API'] },
    { path: '/b24ui/docs/getting-started/installation/nuxt/' }
  ],
  cache: mcpCache('30m'),
  async handler({ path, headings }) {
    let content
    const config = useRuntimeConfig()
    if (!isDocPath(path, config.public.baseUrl)) {
      throw createError({ status: 400, message: `Invalid documentation path: ${path.slice(0, 100)}` })
    }
    const fixPath = withoutTrailingSlash(path.replace(config.public.baseUrl, ''))

    try {
      content = await $fetch<string>(`/raw${fixPath}.md`)
    } catch {
      throw createError({ status: 404, message: `Documentation page not found at path: ${path.slice(0, 100)}. Use b24-ui-search-documentation to find the path.` })
    }
    // Older cached /raw responses can still contain the Markdown stub with HTTP 200.
    if (isNotFoundMarkdown(content)) {
      throw createError({ status: 404, message: `Documentation page not found at path: ${path.slice(0, 100)}. Use b24-ui-search-documentation to find the path.` })
    }

    if (headings && headings.length > 0) {
      content = extractSections(content, headings)
    }

    return withKnowledgeFrontmatter(content, `${config.public.canonicalUrl}${config.public.baseUrl}${withTrailingSlash(fixPath)}`)
  }
})
