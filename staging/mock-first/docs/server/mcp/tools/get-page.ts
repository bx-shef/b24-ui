import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { queryCollection } from '@nuxt/content/server'
import { useEvent, useStorage } from 'nitropack/runtime'
import { createError } from 'h3'
import { z } from 'zod'

export default defineMcpTool({
  title: 'Get page',
  description: 'Read one documentation page by slug.',
  annotations: { readOnlyHint: true },
  inputSchema: { slug: z.string().regex(/^[a-z0-9-]+$/) },
  async handler({ slug }) {
    const page = await queryCollection(useEvent(), 'guide').path('/guide/' + slug).first()
    const markdown = await useStorage('assets:guide').getItemRaw<string>(slug + '.md')
    if (!page || !markdown) throw createError({ statusCode: 404, statusMessage: 'Article not found' })
    return { title: page.title, path: page.path, markdown: markdown.toString() }
  }
})
