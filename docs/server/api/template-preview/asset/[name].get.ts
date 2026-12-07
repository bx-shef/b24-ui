// Снимки и иллюстрации закрытого предпросмотра. Лежат в server/assets, а не в public:
// из public они отдавались бы по прямому адресу без PIN (test/utils/docs-template-preview.spec.ts).
const assets = new Set(['landing-desktop.webp', 'landing-mobile.webp', 'room-before.webp', 'room-after.webp'])

export default defineEventHandler(async (event) => {
  templatePreviewPin(event)
  const name = getRouterParam(event, 'name')
  if (!name || !assets.has(name)) throw createError({ statusCode: 404 })
  if (!getCookie(event, templatePreviewCookie)) throw createError({ statusCode: 404 })
  const session = await templatePreviewSession(event)
  if (!session.data.unlocked) throw createError({ statusCode: 404 })

  const file = await useStorage('assets:server').getItemRaw<Buffer>(`template-preview:${name}`)
  if (!file) throw createError({ statusCode: 404 })
  setResponseHeader(event, 'content-type', 'image/webp')
  return file
})
