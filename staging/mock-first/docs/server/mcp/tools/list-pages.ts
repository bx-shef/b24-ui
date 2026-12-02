import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { queryCollection } from '@nuxt/content/server'
import { useEvent } from 'nitropack/runtime'

export default defineMcpTool({
  title: 'List pages',
  description: 'List the documentation pages.',
  annotations: { readOnlyHint: true },
  handler: () => queryCollection(useEvent(), 'guide').select('path', 'title', 'description').all()
})
