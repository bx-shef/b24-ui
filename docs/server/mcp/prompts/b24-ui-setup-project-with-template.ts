import { defineMcpPrompt } from '@nuxtjs/mcp-toolkit/server'
import { useEvent } from 'nitropack/runtime'
import { z } from 'zod'
import { queryCollection } from '@nuxt/content/server'
import { templatePrompt } from '../../utils/templates'

export default defineMcpPrompt({
  title: 'Подбор шаблона под задачу',
  description: 'Подобрать шаблон Bitrix24 UI под задачу по опубликованному каталогу: фреймворк, демо, репозиторий и README',
  inputSchema: {
    projectType: z.string().describe('Задача или тип проекта своими словами (например, «акционная посадочная мебельной мастерской», «рабочий стол на Vue»)'),
    framework: z.string().optional().describe('Только шаблоны этого фреймворка: "nuxt" или "vue"')
  },
  async handler({ projectType, framework }) {
    const event = useEvent()

    const templatesCollectionItems = await queryCollection(event, 'templates').first()

    return {
      messages: [
        {
          role: 'user' as const,
          content: {
            type: 'text' as const,
            text: templatePrompt(projectType, templatesCollectionItems?.items || [], framework)
          }
        }
      ]
    }
  }
})
