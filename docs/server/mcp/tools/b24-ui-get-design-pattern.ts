import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { z } from 'zod'
import { uiMeta } from '~~/server/utils/knowledge'
import { strictInput } from '~~/server/utils/mcpInput'
import { airFacts } from '~~/utils/air'
import { airPattern } from '~~/server/utils/airLibrary'

export default defineMcpTool({
  title: 'Get Design Pattern',
  description: 'Get an Air pattern with anatomy, constraints, tasks, ten ordered checks and local repair guidance. Use only a public pattern id.',
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  inputSchema: strictInput({
    pattern: z.string().min(1).max(50)
  }),
  inputExamples: [
    { pattern: 'sidepanel' }
  ],
  async handler({ pattern }, extra) {
    const { title, composition, contract, sources, components, tasks, checks } = airPattern(pattern)
    if (extra?.requestId === undefined) return { ...uiMeta(), title, composition, contract, sources }
    return {
      ...uiMeta(), title, composition, contract, sources, components, tasks, checks, notes: airFacts(components),
      review: {
        pattern,
        tool: 'b24-ui-review-interface',
        maxCorrections: 2,
        steps: [
          'Локально воспроизведите действие и сохраните состояние, ввод и кадры двух размеров. При аудите не меняйте файлы.',
          'Сверьте API с установленной версией. При разрешённой правке устраните причину, повторите сборку, типы, кадры и действия.',
          ...(['company', 'sidepanel'].includes(pattern)
            ? [
                'Для формы в панели проверьте оба списка company и sidepanel. Сопоставьте ширину с задачей, измерьте пустоту до действий. Полноэкранный лист на телефоне допустим.',
                'Испытайте каждый выход с изменённым вводом. После правки заново проверьте композицию и защиту данных. Новую проблему исправляйте на локальной копии в пределах общего лимита, не принимайте регрессию.'
              ]
            : []),
          'Остановитесь при повторе сбоя, неисправленной регрессии или ручном изменении. Покажите лучший проверенный diff и пробелы.',
          'Сверьте версию и порядок checks повторно. Передавайте только pattern и номера 1–10 в passed и failed. Пропустите неизмеренное.'
        ]
      }
    }
  }
})
