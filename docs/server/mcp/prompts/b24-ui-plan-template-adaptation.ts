import { defineMcpPrompt } from '@nuxtjs/mcp-toolkit/server'
import { useEvent } from 'nitropack/runtime'
import { z } from 'zod'
import { queryCollection } from '@nuxt/content/server'
import { templateAdaptationPrompt } from '../../utils/templates'

// План адаптации готового шаблона под задачу (решение владельца 02.12.2026: шаблоны — 1:1 переносы
// nuxt-ui-templates, агент берёт шаблон целиком, тестовые данные — приём, а не этап).
// Шаблон и ссылки — из того же каталога docs/content/templates.yml; устаревший алиас b24-ui-plan-mock-template удалён (#300).
export default defineMcpPrompt({
  title: 'План адаптации шаблона',
  description: 'План адаптации готового шаблона каталога под задачу: исходники на ревизии демо, проверка версии пакета и компонентов, сохранение серверной части шаблона',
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
