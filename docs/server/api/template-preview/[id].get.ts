import { templatePreviewContent } from '../../data/templatePreview'
import { loadTemplatePreview } from '../../data/loadTemplatePreview'

export default defineEventHandler(async (event) => {
  templatePreviewPin(event)
  const id = getRouterParam(event, 'id')
  if (!id || !Object.hasOwn(templatePreviewContent, id)) throw createError({ statusCode: 404 })
  if (!getCookie(event, templatePreviewCookie)) return { preview: null }
  const session = await templatePreviewSession(event)
  if (!session.data.unlocked) return { preview: null }

  return loadTemplatePreview(event, id)
})
