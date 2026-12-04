import { defineMcpPrompt } from '@nuxtjs/mcp-toolkit/server'
import { useEvent } from 'nitropack/runtime'
import { z } from 'zod'
import { queryCollection } from '@nuxt/content/server'
import { START_PATH_IDS, setupProjectPrompt } from '../../utils/templates'

// С templateId — та же задача агенту, что даёт кнопка «Начать с шаблона» в каталоге (#254):
// генератор один — docs/shared/templateStart.ts. Без шаблона — подбор по каталогу.
export default defineMcpPrompt({
  title: 'Подбор шаблона и запуск проекта',
  description: 'Подобрать шаблон Bitrix24 UI под задачу по опубликованному каталогу или получить задачу запуска выбранного шаблона: репозиторий и ревизия демо, вопросы о задаче, источники BX-SHEF и REST, правила Вайбкод',
  inputSchema: {
    projectType: z.string().optional().describe('Задача или тип проекта своими словами (например, «акционная посадочная мебельной мастерской», «рабочий стол на Vue»)'),
    framework: z.string().optional().describe('Только шаблоны этого фреймворка: "nuxt" или "vue"'),
    templateId: z.string().optional().describe('Точный `id` шаблона из b24-ui-list-templates (например, «chat-vue»): задача запуска этого шаблона, как у кнопки «Начать с шаблона»'),
    environment: z.enum(START_PATH_IDS as [string, ...string[]]).optional().describe('Где запускается проект: vibecode, cowork, codex, claude-code, local, chat')
  },
  async handler({ projectType, framework, templateId, environment }) {
    const event = useEvent()

    const templatesCollectionItems = await queryCollection(event, 'templates').first()

    return {
      messages: [
        {
          role: 'user' as const,
          content: {
            type: 'text' as const,
            text: setupProjectPrompt({ projectType, framework, templateId, environment }, templatesCollectionItems?.items || [])
          }
        }
      ]
    }
  }
})
