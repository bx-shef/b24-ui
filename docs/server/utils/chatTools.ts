import type { Tool } from 'ai'
import { dynamicTool, jsonSchema } from 'ai'
import { z } from 'zod'
import { tools as mcpToolDefinitions } from '#nuxt-mcp-toolkit/tools.mjs'
import { truncateToolResult } from './chatGuard'
import { requestDevelopmentTool } from './chatDevRequest'
import { inputObject } from './mcpInput'

/** Инструменты MCP-сервера сайта в виде инструментов AI SDK: чат читает ту же документацию, что и внешние агенты. */
function mcpToolsToAiTools() {
  const aiTools: Record<string, Tool> = {}

  for (const def of mcpToolDefinitions as any[]) {
    // The site chat has no per-client MCP permissions and must never publish feedback.
    if (def.enabled || def.annotations?.readOnlyHint === false) continue
    const filename = def._meta?.filename as string | undefined
    const name = def.name || (filename
      ? filename.replace(/\.(ts|js|mts|mjs)$/, '').replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/[_\s]+/g, '-').toLowerCase()
      : null)
    // Only the isolated Play observer may write feedback, never a model.
    if (!name || name === 'b24-ui-agent-feedback') continue

    const input = def.inputSchema ? inputObject(def.inputSchema) : undefined
    const schema = input
      ? z.toJSONSchema(input) as Record<string, unknown>
      : { type: 'object' as const, properties: {} }

    aiTools[name] = dynamicTool({
      description: def.description || '',
      inputSchema: jsonSchema(schema),
      execute: async (args: any) => {
        // Модель чата проверяется той же схемой, что и внешний агент MCP: лишний параметр,
        // `limit: 0` и строка вместо числа — ошибка, а не молча другой ответ (#322).
        const parsed = input ? input.safeParse(args ?? {}) : { success: true as const, data: args }
        if (!parsed.success) {
          return { error: parsed.error.issues.map(issue => issue.message).join(' ') }
        }
        try {
          return truncateToolResult(await def.handler(parsed.data, {}))
        } catch (error: any) {
          return { error: error.statusCode ? `[${error.statusCode}] ${error.message}` : error.message || String(error) }
        }
      }
    })
  }

  return aiTools
}

export const chatTools = {
  ...mcpToolsToAiTools(),
  request_development: requestDevelopmentTool
}
