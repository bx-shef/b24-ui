export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug') ?? ''
  if (!/^[a-z0-9-]+$/.test(slug)) throw createError({ statusCode: 404 })
  const markdown = await useStorage('assets:guide').getItemRaw<string>(slug + '.md')
  if (!markdown) throw createError({ statusCode: 404 })
  setResponseHeader(event, 'Content-Type', 'text/markdown; charset=utf-8')
  return markdown.toString()
})
