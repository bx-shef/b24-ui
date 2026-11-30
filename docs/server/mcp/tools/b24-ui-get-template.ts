import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { useEvent } from 'nitropack/runtime'
import { createError } from 'h3'
import { z } from 'zod'
import { queryCollection } from '@nuxt/content/server'
import { findTemplate } from '../../utils/templates'

export default defineMcpTool({
  title: 'Get Template',
  description: 'Retrieves a template by its title or id (case-insensitive): description, framework, features, and links to its live preview, GitHub repository and one-click deploys when the catalog has them. Nuxt and Vue variants can share a title, so pass `framework` to pick one; without it the first catalog entry wins. Does not include setup instructions or source code. Use `b24-ui-list-templates` to find the exact title or id.',
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  inputSchema: {
    templateName: z.string().describe('The title or id of the template (e.g. "Dashboard", "dashboard-vue")'),
    framework: z.string().optional().describe('Pick the variant for this framework ("nuxt" or "vue") when titles repeat')
  },
  inputExamples: [
    { templateName: 'Dashboard' },
    { templateName: 'Starter', framework: 'vue' }
  ],
  cache: '30m',
  async handler({ templateName, framework }) {
    const event = useEvent()

    const templatesCollectionItems = await queryCollection(event, 'templates').first()
    const templateListing = templatesCollectionItems?.items || []

    const template = findTemplate(templateListing, templateName, framework)

    if (!template) {
      throw createError({ status: 404, message: `Template "${templateName}"${framework ? ` (${framework})` : ''} not found. Use the b24-ui-list-templates tool to see all available templates.` })
    }

    return template
  }
})
