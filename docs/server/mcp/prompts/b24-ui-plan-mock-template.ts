import { defineMcpPrompt } from '@nuxtjs/mcp-toolkit/server'
import { useEvent } from 'nitropack/runtime'
import { z } from 'zod'
import { queryCollection } from '@nuxt/content/server'
import { templateAdaptationPrompt } from '../../utils/templates'

// Устаревший алиас b24-ui-plan-template-adaptation: имя было опубликовано в документации MCP и навыке,
// клиенты могли его запомнить. Отдаёт тот же план адаптации; обязательного этапа на тестовых данных нет
// (решение владельца 02.12.2026). Новым клиентам — b24-ui-plan-template-adaptation.
export default defineMcpPrompt({
  title: 'План адаптации шаблона (устарело)',
  description: 'Устарело: используйте b24-ui-plan-template-adaptation. Тот же план адаптации готового шаблона каталога под задачу',
  inputSchema: {
    templateId: z.string().describe('Точный `id` шаблона из b24-ui-list-templates (например, «dashboard-vue»)'),
    useCase: z.string().describe('Задача пользователя своими словами')
  },
  async handler({ templateId, useCase }) {
    const event = useEvent()
    const catalog = await queryCollection(event, 'templates').first()
    const text = templateAdaptationPrompt(templateId, useCase, catalog?.items || [])
    return { messages: [{ role: 'user' as const, content: { type: 'text' as const, text } }] }
  }
})
