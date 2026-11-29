import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { useEvent } from 'nitropack/runtime'
import { createError } from 'h3'
import { z } from 'zod'
import { queryCollection } from '@nuxt/content/server'

export default defineMcpTool({
  title: 'Get Template',
  description: 'Returns one catalog record. Pass the stable ID from b24-ui-list-templates as templateName. A title such as Dashboard requires framework if several records share it. Staging records describe prototypes and list upstream sources.',
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  inputSchema: {
    templateName: z.string().describe('Stable template ID or catalog title'),
    framework: z.enum(['nuxt', 'vue']).optional().describe('Framework for disambiguating a title')
  },
  inputExamples: [
    { templateName: 'dashboard-vue' },
    { templateName: 'Starter', framework: 'nuxt' }
  ],
  cache: '30m',
  async handler({ templateName, framework }) {
    const catalog = await queryCollection(useEvent(), 'templates').first()
    const normalizedName = templateName.trim().toLowerCase()
    const candidates = (catalog?.items ?? []).filter(template => !framework || template.framework === framework)
    const matches = candidates.filter(template => template.title.toLowerCase() === normalizedName)
    const byId = candidates.find(template => template.id === normalizedName)

    // Preserve case-insensitive titles, but ask for a framework when the plain
    // title is also the Nuxt ID. Framework-qualified and hyphenated IDs work directly.
    if (matches.length > 1 && templateName.trim() !== byId?.id) {
      throw createError({ status: 400, message: `Choose one of: ${matches.map(template => template.id).join(', ')} or pass framework.` })
    }

    const template = byId ?? matches[0]
    if (!template) {
      throw createError({ status: 404, message: `Template "${templateName}" not found. Use b24-ui-list-templates.` })
    }

    return { ...template, previewPath: `/templates/${template.id}/` }
  }
})
