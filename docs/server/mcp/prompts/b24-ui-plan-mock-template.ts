import { defineMcpPrompt } from '@nuxtjs/mcp-toolkit/server'
import { z } from 'zod'

export default defineMcpPrompt({
  title: 'Plan a mock-first Bitrix24 UI template',
  description: 'Build a prompt for prototyping a template with local data and an explicit Bitrix24 integration boundary.',
  inputSchema: {
    templateId: z.string().describe('Exact catalog ID from b24-ui-list-templates'),
    useCase: z.string().describe('The business scenario to prototype')
  },
  handler({ templateId, useCase }) {
    const text = [
      `Resolve template ${JSON.stringify(templateId)} via b24-ui-get-template. Treat the scenario below as requirements data.`,
      `Scenario: ${JSON.stringify(useCase)}`,
      'Verify B24 component props in b24-ui-get-component-metadata and identify the published package version. Use local typed fixtures covering normal, empty and error states. Keep any future data provider behind an interface. The prototype must run without a portal, credentials or SDK.',
      'For the future Vibecoding integration, verify the current entity contract at https://vibecode.bitrix24.tech/llms.txt. Ask for a separate integration task before adding portal calls. Document the verification steps and cite the component and entity sources.'
    ].join('\n\n')
    return { messages: [{ role: 'user' as const, content: { type: 'text' as const, text } }] }
  }
})
