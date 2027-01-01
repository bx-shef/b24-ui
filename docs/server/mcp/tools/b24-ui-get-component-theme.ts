import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { createError } from 'h3'
import { z } from 'zod'
import { upperFirst } from 'scule'
import * as themes from '../../../.nuxt/b24ui'
import { describeComponentTheme, themeKey } from '../../utils/componentTheme'
import { strictInput } from '../../utils/mcpInput'

export default defineMcpTool({
  title: 'Get Component Theme',
  description: 'Read the generated Bitrix24 UI Air theme before customizing b24ui. Returns slots, static data-slot matches from the primary SFC, variant values, defaults, compound variants and explicit CSS variable references in utility classes. Use full for variant classes by slot. Does not include project overrides.',
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  inputSchema: strictInput({
    componentName: z.string().max(100).regex(/^[a-z][a-z0-9-]*$/i).describe('Button, B24Button or b24-button'),
    full: z.boolean().optional().describe('Include variant classes by slot')
  }),
  inputExamples: [
    { componentName: 'Button' },
    { componentName: 'B24SelectMenu' },
    { componentName: 'Card', full: true }
  ],
  handler({ componentName, full }) {
    const key = themeKey(themes, componentName)
    if (!key) throw createError({ statusCode: 404, message: 'Component theme not found' })
    const name = upperFirst(key)
    const dataSlots = useRuntimeConfig().themeDataSlots as Record<string, string[]>
    const theme = Object.hasOwn(themes, key) ? themes[key as keyof typeof themes] : undefined
    const result = describeComponentTheme(theme, dataSlots['B24' + name] ?? [], full)
    if (!result) throw createError({ statusCode: 404, message: 'Component theme not found' })
    return { name, configKey: key, ...result }
  }
})
