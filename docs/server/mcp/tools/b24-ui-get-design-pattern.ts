import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { z } from 'zod'
import { uiMeta } from '~~/server/utils/knowledge'
import { strictInput } from '~~/server/utils/mcpInput'
import { airPattern } from '~~/server/utils/airLibrary'

export default defineMcpTool({
  title: 'Get Design Pattern',
  description: 'Get an Air pattern with anatomy, constraints, evidence and source issues.',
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
  async handler({ pattern }) {
    const { title, composition, contract, sources } = airPattern(pattern)
    return { ...uiMeta(), title, composition, contract, sources }
  }
})
