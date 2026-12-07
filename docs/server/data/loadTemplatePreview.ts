import { queryCollection } from '@nuxt/content/server'
import { buildPreviewPrompt } from '#shared/templatePreview'
import { templateDemoUrl, templateSourceUrl } from '#shared/templates'
import { comparisonPrompt, renovationArea, renovationPackages, renovationPrompt } from './landingCampaignExample'
import { landingCatalog } from './landingCatalog'
import { templatePreviewContent } from './templatePreview'

import type { H3Event } from 'h3'

export async function loadTemplatePreview(event: H3Event, id: string | undefined) {
  const catalog = await queryCollection(event, 'templates').first()
  const item = catalog?.items.find(item => item.id === id)
  const pilot = id && Object.hasOwn(templatePreviewContent, id) ? templatePreviewContent[id] : undefined
  if (!item || !pilot || !item.repository || !item.revision) {
    throw createError({ statusCode: 404 })
  }

  const exampleCards = landingCatalog.map(({ keywords: _keywords, ...card }) => card)

  return {
    preview: {
      title: item.title,
      description: pilot.description,
      demo: templateDemoUrl(item),
      source: templateSourceUrl(item),
      revision: item.revision,
      uiVersion: item.uiVersion,
      upstream: item.sources ?? [],
      screenshots: pilot.captureRevision === item.revision ? { desktop: pilot.desktop, mobile: pilot.mobile } : undefined,
      scenario: { ...pilot.scenario, href: item.links?.find(link => link.to && new URL(link.to).pathname === pilot.scenario.path)?.to },
      campaign: id === 'landing' ? { catalog: exampleCards, comparisonPrompt, renovationArea, renovationPackages, renovationPrompt } : undefined,
      prompt: buildPreviewPrompt({ ...item, repository: item.repository, revision: item.revision })
    }
  }
}
