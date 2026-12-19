import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { z } from 'zod'
import { uiMeta } from '~~/server/utils/knowledge'
import { strictInput } from '~~/server/utils/mcpInput'
import { airPattern } from '~~/server/utils/airLibrary'

export default defineMcpTool({
  title: 'Get Interaction Contract',
  description: 'Get state transitions, focus and adaptive behaviour for an Air pattern.',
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
    return { ...uiMeta(), contract: airPattern(pattern).contract }
  }
})
