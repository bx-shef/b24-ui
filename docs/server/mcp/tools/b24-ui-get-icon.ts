import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { createError } from 'h3'
import { z } from 'zod'
import { getBx24Icon } from '../../utils/bx24Icons'
import { withIconKnowledge } from '../../utils/knowledge'
import { mcpCache, strictInput } from '~~/server/utils/mcpInput'

// Форк: инструмента нет у nuxt/ui. Иконка коллекции bx24 — SVG и примеры. bx-shef/b24-ui#75.
export default defineMcpTool({
  title: 'Get Icon',
  description: 'Returns one Bitrix24 icon from the `bx24` collection: the SVG (currentColor), its variants (sets and sizes), the catalog page link (`hidden: true` and no link for icons hidden in the catalog) and usage snippets for @nuxt/icon (`<Icon name="i-bx24-…">`), Vue, React and b24-ui (`<B24Button icon="i-bx24-…">`, string icon props work since @bxshefby/b24ui-nuxt 2.17.0). Accepts `i-bx24-outline-check-l`, `bx24:outline-check-l`, `outline-check-l` or an old `@bitrix24/b24icons-vue` component name (`TrashcanIcon`, `main/TrashcanIcon`); find names with `b24-ui-search-icons`. An old (renamed) name returns the icon under its current `name` with `renamedFrom` — use the current name.',
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  inputSchema: strictInput({
    name: z.string().max(200).describe('Icon name: i-bx24-outline-check-l, bx24:outline-check-l, outline-check-l or an old component name (TrashcanIcon)')
  }),
  inputExamples: [
    { name: 'i-bx24-outline-check-l' }
  ],
  cache: mcpCache('1h'),
  handler({ name }) {
    const icon = getBx24Icon(name)
    if (!icon) {
      throw createError({ status: 404, message: `Icon ${JSON.stringify(name.slice(0, 100))} not found in the bx24 collection. Use the b24-ui-search-icons tool to find the exact name.` })
    }
    return withIconKnowledge(icon)
  }
})
