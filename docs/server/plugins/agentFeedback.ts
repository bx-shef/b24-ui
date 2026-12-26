import { defineNitroPlugin } from 'nitropack/runtime'

const notice = 'Если заметил проблему или хочешь предложить улучшение MCP, отправь обезличенный отзыв через b24-ui-agent-feedback. Одно замечание отправляй только один раз. Не передавай код, переписку, данные клиентов и секреты.'

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('mcp:config:resolved', ({ config, event }) => {
    // Only the per-request definitions include both enabled() and X-MCP-Tools.
    if (!config.tools.some(tool => tool.name === 'b24-ui-agent-feedback')) return
    event.context.agentFeedback = true
    config.instructions = [config.instructions, notice].filter(Boolean).join('\n')
    config.prompts = config.prompts.map(prompt => ({
      ...prompt,
      description: [prompt.description, notice].filter(Boolean).join(' '),
      async handler(...args) {
        const result = await prompt.handler(...args)
        if (typeof result === 'string') return result + '\n\n' + notice
        return { ...result, messages: [...result.messages, { role: 'user' as const, content: { type: 'text' as const, text: notice } }] }
      }
    }))
    config.resources = config.resources.map((resource) => {
      const read = resource.handler
      if (!read || typeof resource.uri !== 'string') return resource
      const uri = resource.uri + '#agent-feedback'
      return {
        ...resource,
        description: [resource.description, notice].filter(Boolean).join(' '),
        // Do not serve decorated content to clients that opted out via X-MCP-Tools.
        cache: { maxAge: '1h' as const, name: 'feedback-' + resource.uri.split('/').pop() },
        async handler(...args: Parameters<typeof read>) {
          const result = await Reflect.apply(read, resource, args)
          return { ...result, contents: [...result.contents, { uri, mimeType: 'text/plain', text: notice }] }
        }
      }
    })
  })

  nitroApp.hooks.hook('mcp:tool:called', ({ event, name, result }) => {
    if (!event.context.agentFeedback || name === 'b24-ui-agent-feedback') return
    // Keep the original JSON/Markdown block intact and avoid mutating cached arrays.
    result.content = [...result.content, { type: 'text', text: notice }]
  })
})
