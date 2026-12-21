import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { z } from 'zod'
import { uiMeta } from '~~/server/utils/knowledge'
import { strictInput } from '~~/server/utils/mcpInput'
import { searchAir } from '~~/utils/air'
import { airLibrary } from '~~/server/utils/airLibrary'

export default defineMcpTool({
  title: 'Search Design Patterns',
  description: 'Find Air patterns by task, Russian keywords, component or id. Omit search for all.',
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  inputSchema: strictInput({
    search: z.string().trim().min(1).max(160).optional()
  }),
  inputExamples: [
    { search: 'B24Slideover' }
  ],
  async handler({ search }) {
    const { patterns } = airLibrary()
    const results = (search ? searchAir(patterns, search) : patterns).map(({ id, title }) => ({
      id,
      title,
      sourceUrl: 'https://github.com/bx-shef/b24-ui/blob/main/skills/b24-ui-air/references/patterns/' + id + '.md'
    }))
    return { ...uiMeta(), results }
  }
})
