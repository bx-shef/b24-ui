import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { useEvent } from 'nitropack/runtime'
import { z } from 'zod'
import { queryCollection } from '@nuxt/content/server'

export default defineMcpTool({
  title: 'List Templates',
  description: 'Lists the Bitrix24 UI templates with their full records and a `total` count. Pass `framework` to keep only templates whose framework matches exactly, ignoring case. An unknown value returns an empty list. Use the stable id with b24-ui-get-template. Staging records link to mock previews and upstream sources.',
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  inputSchema: {
    framework: z.string().optional().describe('Filter templates by framework (e.g., "nuxt", "vue")')
  },
  inputExamples: [
    { framework: 'nuxt' },
    {}
  ],
  cache: '1h',
  async handler({ framework }) {
    const event = useEvent()

    const templatesCollectionItems = await queryCollection(event, 'templates').first()

    const templateListing = templatesCollectionItems?.items || []

    const normalizedFramework = framework?.toLowerCase()
    const filteredTemplates = normalizedFramework
      ? templateListing.filter(
          (template: { framework?: string }) =>
            template.framework?.toLowerCase() === normalizedFramework
        )
      : templateListing

    return {
      templates: filteredTemplates.map(template => ({ ...template, previewPath: `/templates/${template.id}/` })),
      total: filteredTemplates.length
    }
  }
})
