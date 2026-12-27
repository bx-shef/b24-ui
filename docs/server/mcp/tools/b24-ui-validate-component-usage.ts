import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { z } from 'zod'
import { uiMeta } from '~~/server/utils/knowledge'
import { strictInput } from '~~/server/utils/mcpInput'
import { interactionHint } from '~~/utils/playGuide'
import { validateUsage } from '~~/utils/air'
import { fallbackSurface, fetchComponentMetadata, playComponentNames } from '~~/server/utils/componentMeta'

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
  async handler({ tag, ...usage }, extra) {
    const name = tag.replace(/^B24/, '')
    if (!playComponentNames().includes(name)) return { error: 'Unknown component' }
    const notes = extra?.requestId === undefined ? {} : { guidance: interactionHint(tag) }
    const surface = await fetchComponentMetadata(name, { signal: AbortSignal.timeout(3000) }).catch(() => null)
    if (!surface || surface.pascalName !== tag) {
      const declared = fallbackSurface(tag)
      if (!declared) return { error: 'No verified metadata' }
      return { ...uiMeta(), ...notes, source: 'declared members only', ...validateUsage(declared, usage) }
    }
    const members = { props: surface.props ?? [], emits: surface.emits ?? [], slots: surface.slots ?? [] }
    return { ...uiMeta(), ...notes, source: 'component metadata', ...validateUsage(members, usage) }
  }
})
