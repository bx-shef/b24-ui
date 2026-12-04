import { queryCollection } from '@nuxt/content/server'
import { buildPreviewPrompt } from '#shared/templatePreview'
import { templateDemoUrl, templateSourceUrl } from '#shared/templates'
import { templatePreviewContent } from '../../data/templatePreview'

export default defineEventHandler(async (event) => {
  templatePreviewPin(event)
  if (!getCookie(event, templatePreviewCookie)) return { preview: null }
  const session = await templatePreviewSession(event)
  if (!session.data.unlocked) return { preview: null }

  const id = getRouterParam(event, 'id')
  const catalog = await queryCollection(event, 'templates').first()
  const item = catalog?.items.find(item => item.id === id)
  const pilot = id && Object.hasOwn(templatePreviewContent, id) ? templatePreviewContent[id] : undefined
  if (!item || !pilot || !item.repository || !item.revision) {
    throw createError({ statusCode: 404 })
  }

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
      prompt: buildPreviewPrompt({ ...item, repository: item.repository, revision: item.revision })
    }
  }
})
