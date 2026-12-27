import { defineMcpResource } from '@nuxtjs/mcp-toolkit/server'
import { useEvent } from 'nitropack/runtime'
import { queryCollection } from '@nuxt/content/server'

export default defineMcpResource({
  title: 'Шаблоны Bitrix24 UI',
  uri: 'resource://bitrix24-ui/templates',
  description: 'Профиль Вайбкода в deploy.vibecode включает SHA, сборку, упаковку catalog для GitHub Action и раздельные подтверждения local и live. Опубликованный каталог шаблонов Bitrix24 UI (Nuxt и Vue): описание, репозиторий с веткой main, демо, превью и оригинальные шаблоны каждого',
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
