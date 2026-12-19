import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { z } from 'zod'
import { strictInput } from '~~/server/utils/mcpInput'
import { validateUsage } from '~~/utils/air'
import { fetchComponentMetadata, playComponentNames } from '~~/server/utils/componentMeta'

export default defineMcpTool({
  title: 'Validate Component Usage',
  description: 'Check exact public names on one component. Use PascalCase tag, camelCase props and modelValue for default v-model.',
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  inputSchema: strictInput({
    tag: z.string().regex(/^(?:B24|Prose)[A-Z][a-zA-Z0-9]{0,64}$/),
    props: z.array(z.string().min(1).max(80)).max(32).optional(),
    events: z.array(z.string().min(1).max(80)).max(32).optional(),
    slots: z.array(z.string().min(1).max(80)).max(32).optional(),
    models: z.array(z.string().min(1).max(80)).max(32).optional()
  }),
  inputExamples: [
    { tag: 'B24Slideover', models: ['open'] }
  ],
  async handler({ tag, ...usage }) {
    const name = tag.replace(/^B24/, '')
    if (!playComponentNames().includes(name)) return { error: 'Unknown component' }
    const surface = await fetchComponentMetadata(name, { signal: AbortSignal.timeout(3000) }).catch(() => null)
    if (!surface || surface.pascalName !== tag) return { error: 'No verified metadata' }
    return validateUsage({ props: surface.props ?? [], emits: surface.emits ?? [], slots: surface.slots ?? [] }, usage)
  }
})
