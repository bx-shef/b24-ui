import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { z } from 'zod'
import { uiMeta } from '~~/server/utils/knowledge'
import { strictInput } from '~~/server/utils/mcpInput'
import { airPattern } from '~~/server/utils/airLibrary'

export default defineMcpTool({
  title: 'Get Composition Example',
  description: 'Get a local Vue example and a Play URL by Air pattern id.',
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
    const { code, link } = airPattern(pattern)
    const { canonicalUrl, baseUrl } = useRuntimeConfig().public
    const site = String(canonicalUrl || 'https://b24-ui.bx-shef.by').replace(/\/$/, '')
    const base = String(baseUrl || '').replace(/^\/+|\/+$/g, '')
    return { ...uiMeta(), code, link: site + (base ? '/' + base : '') + link }
  }
})
