import { loadTemplatePreview } from '../../data/loadTemplatePreview'

export default defineEventHandler(async (event) => {
  templatePreviewPin(event)
  if (!getCookie(event, templatePreviewCookie)) return { preview: null }
  const session = await templatePreviewSession(event)
  if (!session.data.unlocked) return { preview: null }

  return loadTemplatePreview(event, getRouterParam(event, 'id'))
})
