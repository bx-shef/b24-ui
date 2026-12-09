import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { useEvent } from 'nitropack/runtime'
import { createError } from 'h3'
import { z } from 'zod'
import { uiMeta } from '~~/server/utils/knowledge'
import { kebabCase } from 'scule'
import { queryCollection } from '@nuxt/content/server'
import { normalizeComponentName } from '~~/server/utils/normalizeComponentName'
import { withTrailingSlash, withoutTrailingSlash } from 'ufo'
import { mcpCache, strictInput } from '~~/server/utils/mcpInput'
import { extractSections, foundSections } from '~~/server/utils/extractSections'

const sectionList = ['usage', 'examples', 'api', 'theme', 'changelog', 'accessibility']
const sectionEnum = z.enum(sectionList)

export default defineMcpTool({
  title: 'Get Component',
  description: 'Retrieves Bitrix24 UI component documentation and details. Use the `sections` parameter to fetch only specific parts of the documentation to reduce response size. Use `b24-ui-get-component-metadata` instead when you only need structured props, slots and events.',
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  inputSchema: strictInput({
    componentName: z.string().describe('Component name. Accepts `Button`, `B24Button`, `button` or `b24-button`.'),
    sections: z.array(sectionEnum).optional().describe(`Specific sections to return: ${sectionList.join(', ')}. If omitted, returns full documentation.`)
  }),
  inputExamples: [
    { componentName: 'Button', sections: ['usage', 'api'] },
    { componentName: 'B24Modal' },
    { componentName: 'Table', sections: ['examples'] }
  ],
  cache: mcpCache('30m'),
  async handler({ componentName, sections }) {
    const event = useEvent()
    const config = useRuntimeConfig()

    // Normalize component name by removing "B24" or "b24-" prefix if present
    const normalizedName = normalizeComponentName(componentName)

    // Convert to kebab-case for path lookup
    const kebabName = kebabCase(normalizedName)

    // Get component documentation using queryCollection
    const page = await queryCollection(event, 'docs')
      .where('path', 'LIKE', `%/components/${kebabName}`)
      .where('extension', '=', 'md')
      .select('id', 'title', 'description', 'path', 'category', 'links')
      .first()

    if (!page) {
      throw createError({ status: 404, message: `Component '${componentName}' not found in documentation` })
    }

    const fullDocumentation = await $fetch<string>(`/raw${withoutTrailingSlash(page.path)}.md`)

    let documentation = fullDocumentation
    let returned: string[] = ['full']
    let missing: string[] = []

    // If sections are specified, extract only those sections
    if (sections && sections.length > 0) {
      sections = [...new Set(sections)]
      documentation = extractSections(fullDocumentation, sections)
      // Только найденные разделы: «theme» без текста темы агент принимал за пустую тему (#322)
      returned = foundSections(fullDocumentation, sections)
      missing = sections.filter(section => !returned.includes(section))
    }

    return {
      ...uiMeta(),
      name: normalizedName,
      title: page.title,
      description: page.description,
      category: page.category,
      documentation,
      documentation_url: `${config.public.canonicalUrl}${config.public.baseUrl}${withTrailingSlash(page.path)}`,
      sourceUrl: `${config.public.canonicalUrl}${config.public.baseUrl}${withTrailingSlash(page.path)}`,
      sections_returned: returned,
      ...(missing.length && { sections_missing: missing, note: `The page has no section ${missing.join(', ')}.` })
    }
  }
})
