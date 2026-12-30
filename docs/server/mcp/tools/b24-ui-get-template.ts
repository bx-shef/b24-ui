import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { useEvent } from 'nitropack/runtime'
import { createError } from 'h3'
import { z } from 'zod'
import { queryCollection } from '@nuxt/content/server'
import { findTemplate } from '../../utils/templates'
import { mcpCache, strictInput } from '~~/server/utils/mcpInput'

export default defineMcpTool({
  title: 'Шаблон',
  description: 'Если доступен deploy.vibecode, он содержит профиль Вайбкода с ревизией main на момент сборки сайта, параметрами запуска и ссылками на инструкцию и workflow. Получение профиля ничего не публикует. Шаблон по `id` или заголовку (без учёта регистра): описание, фреймворк, репозиторий на GitHub, `branch` — ветка main, ссылки на демо, превью и оригинальные шаблоны nuxt-ui-templates (`sources`). У вариантов Nuxt и Vue заголовок бывает одинаковым — уточните `framework` или передайте `id` (например, «dashboard-vue»); без уточнения берётся первая запись каталога. Инструкции по запуску — в README репозитория, кода шаблона здесь нет. Шаблон берут целиком и адаптируют под задачу (промпт b24-ui-plan-template-adaptation). Точный `id` — из `b24-ui-list-templates`.',
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  inputSchema: strictInput({
    templateName: z.string().describe('id или заголовок шаблона (например, "landing", "dashboard-vue")'),
    framework: z.string().optional().describe('Фреймворк варианта ("nuxt" или "vue"), если заголовки совпадают')
  }),
  inputExamples: [
    { templateName: 'landing' },
    { templateName: 'Dashboard', framework: 'vue' }
  ],
  cache: mcpCache('30m'),
  async handler({ templateName, framework }) {
    const event = useEvent()

    const templatesCollectionItems = await queryCollection(event, 'templates').first()
    const templateListing = templatesCollectionItems?.items || []

    const template = findTemplate(templateListing, templateName, framework)

    if (!template) {
      throw createError({ status: 404, message: `Шаблон «${templateName}»${framework ? ` (${framework})` : ''} не найден в опубликованном каталоге. Список шаблонов — инструмент b24-ui-list-templates${framework ? `, шаблоны этого фреймворка — с framework=${framework}` : ''}.` })
    }

    return template
  }
})
