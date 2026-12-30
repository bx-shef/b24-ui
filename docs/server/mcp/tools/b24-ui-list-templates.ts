import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { useEvent } from 'nitropack/runtime'
import { z } from 'zod'
import { queryCollection } from '@nuxt/content/server'
import { filterTemplates } from '../../utils/templates'
import { mcpCache, strictInput } from '~~/server/utils/mcpInput'

export default defineMcpTool({
  title: 'Список шаблонов',
  description: 'Если доступен deploy.vibecode, он содержит профиль Вайбкода с ревизией main на момент сборки сайта, параметрами запуска и ссылками на инструкцию и workflow. Получение профиля ничего не публикует. Опубликованный каталог шаблонов Bitrix24 UI: полные записи (id, заголовок, фреймворк, описание, репозиторий, `branch` — ветка main, демо, превью, оригинальные шаблоны nuxt-ui-templates) и число `total`. С `framework` остаются только шаблоны этого фреймворка (без учёта регистра); неизвестное значение даёт пустой список. Отсюда берут точный `id` или заголовок для `b24-ui-get-template`.',
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  inputSchema: strictInput({
    framework: z.string().optional().describe('Фреймворк шаблонов: "nuxt" или "vue". Без параметра — весь каталог')
  }),
  inputExamples: [
    { framework: 'nuxt' },
    {}
  ],
  cache: mcpCache('1h'),
  async handler({ framework }) {
    const event = useEvent()

    const templatesCollectionItems = await queryCollection(event, 'templates').first()

    const templateListing = templatesCollectionItems?.items || []

    const filteredTemplates = filterTemplates(templateListing, framework)

    return {
      templates: filteredTemplates,
      total: filteredTemplates.length
    }
  }
})
