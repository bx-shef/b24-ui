import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { z } from 'zod'
import { strictInput } from '~~/server/utils/mcpInput'
import { airLibrary } from '~~/server/utils/airLibrary'

export default defineMcpTool({
  title: 'Get Design Tokens',
  description: 'Get Air semantic design tokens and viewport checks.',
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  inputSchema: strictInput({
    section: z.literal('air').optional()
  }),
  inputExamples: [
    { section: 'air' }
  ],
  async handler() {
    return airLibrary().tokens
  }
})
