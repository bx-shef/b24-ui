import { queryCollection } from '@nuxt/content/server'

export default defineEventHandler(async (event) => {
  const pages = await queryCollection(event, 'guide').select('path', 'title', 'description').all()
  setResponseHeader(event, 'Content-Type', 'text/plain; charset=utf-8')
  return ['# Bitrix24 UI Docs', '', ...pages.map(page =>
    `- [${page.title}](/api/raw/${page.path.split('/').at(-1)}): ${page.description}`
  )].join('\n')
})
