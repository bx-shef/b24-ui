import { tool } from 'ai'
import { z } from 'zod'
import { SDK_TOOLS, callSdkTool, createSdkBudget } from './sdkDocs'

/**
 * Инструменты чата к JS SDK (`@bxshefby/b24jssdk`): только чтение, REST на портале не вызывается.
 * Собираются заново на каждый запрос чата: у каждого вопроса свой предел обращений (`createSdkBudget`).
 */
export function createSdkTools(budget = createSdkBudget()) {
  return {
    [SDK_TOOLS.search]: tool({
      description: 'Поиск по документации JS SDK Битрикс24 (b24-js-sdk.bx-shef.by): классы, методы, пакетные запросы, примеры. Вернёт product, version и у каждого результата sourceUrl — давай эту ссылку пользователю. Любой вопрос про SDK подтверждай этим инструментом и `b24-jssdk-get-documentation-page`, не отвечай про API SDK по памяти. Не больше 4 обращений к SDK на вопрос. Только чтение, REST на портале не вызывается.',
      inputSchema: z.object({
        query: z.string().min(2).max(200).describe('Поисковый запрос, 2–200 знаков'),
        limit: z.number().int().min(1).max(20).optional().describe('Сколько результатов, 1–20')
      }),
      execute: async (input, options) => callSdkTool(SDK_TOOLS.search, input, { budget, signal: options?.abortSignal })
    }),
    [SDK_TOOLS.get]: tool({
      description: 'Markdown-страница документации JS SDK Битрикс24 по пути `/docs/...` из результатов `b24-jssdk-search-documentation`. В начале — product, version и canonical_url. Только чтение.',
      inputSchema: z.object({
        path: z.string().describe('Путь страницы вида /docs/actions/batch')
      }),
      execute: async (input, options) => callSdkTool(SDK_TOOLS.get, input, { budget, signal: options?.abortSignal })
    })
  }
}
