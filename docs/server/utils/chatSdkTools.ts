import { tool } from 'ai'
import { z } from 'zod'
import { SDK_TOOLS, callSdkTool } from './sdkDocs'

/** Поиск по документации JS SDK (`@bxshefby/b24jssdk`): только чтение, REST на портале не вызывается. */
export const sdkSearchTool = tool({
  description: 'Поиск по документации JS SDK Битрикс24 (b24-js-sdk.bx-shef.by): классы, методы, пакетные запросы, примеры. Вернёт product, version и у каждого результата sourceUrl — давай эту ссылку пользователю. Любой вопрос про SDK подтверждай этим инструментом и `b24-jssdk-get-documentation-page`, не отвечай про API SDK по памяти. Только чтение, REST на портале не вызывается.',
  inputSchema: z.object({
    query: z.string().min(2).max(200).describe('Поисковый запрос, 2–200 знаков'),
    limit: z.number().int().min(1).max(20).optional().describe('Сколько результатов, 1–20')
  }),
  execute: async input => callSdkTool(SDK_TOOLS.search, input)
})

/** Страница документации JS SDK по пути из результатов поиска. */
export const sdkGetPageTool = tool({
  description: 'Markdown-страница документации JS SDK Битрикс24 по пути `/docs/...` из результатов `b24-jssdk-search-documentation`. В начале — product, version и canonical_url. Только чтение.',
  inputSchema: z.object({
    path: z.string().describe('Путь страницы вида /docs/actions/batch')
  }),
  execute: async input => callSdkTool(SDK_TOOLS.get, input)
})
