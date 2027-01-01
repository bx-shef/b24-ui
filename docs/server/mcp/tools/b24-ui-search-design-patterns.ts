import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { z } from 'zod'
import { uiMeta } from '~~/server/utils/knowledge'
import { strictInput } from '~~/server/utils/mcpInput'
import { searchAir } from '~~/utils/air'
import { airLibrary } from '~~/server/utils/airLibrary'

export default defineMcpTool({
  title: 'Search Design Patterns',
  description: 'Rank Air patterns by task, component or id. Compare the first three by composition. Empty results mean no match. Omit search for all.',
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
  async handler({ search }, extra) {
    // Direct invocations by the docs chat pass {}. Keep the compact response there.
    const external = extra?.requestId !== undefined
    const { patterns } = airLibrary()
    const results = (search ? searchAir(patterns, search, [], external) : patterns).map(({ id, title, tasks, composition }) => ({
      ...(external && { tasks: tasks.map(item => item.task), composition: composition.slice(0, 240) }),
      id,
      title,
      sourceUrl: 'https://github.com/bx-shef/b24-ui/blob/main/skills/b24-ui-air/references/patterns/' + id + '.md'
    }))
    return { ...uiMeta(), results }
  }
})
