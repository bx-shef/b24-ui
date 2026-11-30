import { defineMcpResource } from '@nuxtjs/mcp-toolkit/server'
import { useEvent } from 'nitropack/runtime'
import { queryCollection } from '@nuxt/content/server'

export default defineMcpResource({
  title: 'Bitrix24 UI Templates',
  uri: 'resource://bitrix24-ui/templates',
  description: 'Complete list of available Bitrix24 UI templates (Nuxt and Vue) with their features and links',
  cache: '1h',
  async handler(uri: URL) {
    const event = useEvent()

    const templatesCollectionItems = await queryCollection(event, 'templates').first()

    const templateListing = templatesCollectionItems?.items || []

    return {
      contents: [{
        uri: uri.toString(),
        mimeType: 'application/json',
        text: JSON.stringify({
          templates: templateListing,
          total: templateListing.length
        }, null, 2)
      }]
    }
  }
})
