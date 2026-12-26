import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { getHeader } from 'h3'
import { useEvent } from 'nitropack/runtime'
import { strictInput } from '../../utils/mcpInput'
import { clientAddress } from '../../utils/chatGuard'
import { fields } from '../../feedback/report'
import { agentFeedback, feedbackEnabled } from '../../feedback/service'

export default defineMcpTool({
  name: 'b24-ui-agent-feedback',
  title: 'Замечание или предложение для B24 UI',
  description: 'Создаёт публичное issue в bx-shef/b24-ui. Сообщи о проблеме или предложи улучшение MCP. Укажи компонент (component) или инструмент (tool). Выбирай только подходящие значения из списка. Не передавай код приложения, разговор, данные клиентов, адреса, документы, логи и секреты. Для предложения пакетного поиска укажи expected=batch_search и result=missing. Для каждого замечания создай UUID v4 и сохраняй его при повторах, включая unknown.',
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
  enabled: () => feedbackEnabled(),
  inputSchema: strictInput({
    ...fields
  }),
  async handler(input) {
    try {
      const event = useEvent()
      const address = clientAddress(getHeader(event, 'x-forwarded-for'), event.node.req.socket.remoteAddress)
      return await agentFeedback(input, useRuntimeConfig(event).playComponentNames, address)
    } catch {
      return { status: 'unavailable' }
    }
  }
})
