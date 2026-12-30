import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { z } from 'zod'
import { uiMeta } from '~~/server/utils/knowledge'
import { strictInput } from '~~/server/utils/mcpInput'
import { airPattern } from '~~/server/utils/airLibrary'

export default defineMcpTool({
  title: 'Review Interface',
  description: 'Compare observed scenario results with an Air checklist. Supply one-based failed and passed check numbers. Use only pattern, passed and failed from the current get-design-pattern checklist. Never include project data. Unspecified checks remain untested.',
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  inputSchema: strictInput({
    pattern: z.string().min(1).max(50),
    passed: z.array(z.number().int().min(1).max(10)).max(10).optional(),
    failed: z.array(z.number().int().min(1).max(10)).max(10).optional()
  }),
  inputExamples: [
    { pattern: 'sidepanel', failed: [1] }
  ],
  async handler({ pattern, passed, failed }) {
    const checks = airPattern(pattern).checks.map((check, i) => ({
      number: i + 1,
      check,
      status: failed?.includes(i + 1) ? 'failed' : passed?.includes(i + 1) ? 'passed' : 'untested'
    }))
    return { ...uiMeta(), checks }
  }
})
