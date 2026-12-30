import { withoutBase } from 'ufo'
import type { H3Event } from 'h3'
import { defineNitroPlugin } from 'nitropack/runtime'
import type { PageCollectionItemBase } from '@nuxt/content'
import { clearMD } from '../utils/clearMD'
import { localizeLlmsIndex, rewriteLlmsSections } from '../utils/llms'

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('content:llms:generate:document', async (event: H3Event, doc: PageCollectionItemBase) => {
    if (doc.body.value[0]?.[0] !== 'h1') {
      doc.body.value.push(['hr', {}, ''])
      doc.body.value.unshift(['blockquote', {}, doc.description])
    }

    await transformMDC(event, doc as any)
  })

  nitroApp.hooks.hook('llms:generate', (_, { sections }) => {
    const config = useRuntimeConfig()
    rewriteLlmsSections(sections, `${config.public.canonicalUrl}${config.public.baseUrl}`)
  })

  /**
   * @see docs/server/routes/raw/[...slug].md.get.ts
   */
  nitroApp.hooks.hook('beforeResponse', (event, content) => {
    const path = withoutBase(getRequestURL(event).pathname, useRuntimeConfig(event).app.baseURL)
    if (path === '/llms.txt' && typeof content.body === 'string') {
      content.body = localizeLlmsIndex(content.body)
    }
    if (path === '/llms-full.txt') {
      content.body = clearMD(content.body)
    }
  })
})
