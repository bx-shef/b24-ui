import { defineMcpPrompt } from '@nuxtjs/mcp-toolkit/server'
import { useEvent } from 'nitropack/runtime'
import { z } from 'zod'
import { queryCollection } from '@nuxt/content/server'
import { filterTemplates, templateSummary } from '../../utils/templates'

export default defineMcpPrompt({
  title: 'Setup Project with Template',
  description: 'Guide through setting up a new project with a Bitrix24 UI template',
  inputSchema: {
    projectType: z.string().describe('Type of project (dashboard, landing page, chat, docs, etc.)'),
    framework: z.string().optional().describe('Only templates for this framework ("nuxt" or "vue")')
  },
  async handler({ projectType, framework }) {
    const event = useEvent()

    const templatesCollectionItems = await queryCollection(event, 'templates').first()

    const templates = filterTemplates(templatesCollectionItems?.items || [], framework).map(templateSummary)

    return {
      messages: [
        {
          role: 'user' as const,
          content: {
            type: 'text' as const,
            text: `Guide me through setting up a new ${projectType} project with Bitrix24 UI${framework ? ` (${framework})` : ''}. Pick the closest template, clone its repository and follow its README. Here are available templates: ${JSON.stringify(templates, null, 2)}`
          }
        }
      ]
    }
  }
})
