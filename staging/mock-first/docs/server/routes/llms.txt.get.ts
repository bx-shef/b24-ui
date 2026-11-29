import { queryCollection } from '@nuxt/content/server'

export default defineEventHandler(async (event) => {
  const pages = await queryCollection(event, 'guide').select('path', 'title', 'description').all()
  setResponseHeader(event, 'Content-Type', 'text/plain; charset=utf-8')
  return [
    '# Смена — справочник управляющего кофейней',
    '',
    'Демонстрационные регламенты. [База знаний Битрикс24](https://www.bitrix24.ru/features/company/knowledge-base/).',
    '',
    ...pages.map(
      (page) =>
        `- [${page.title}](https://docs.templates.bx-shef.by/api/raw/${page.path.split('/').at(-1)}): ${page.description}`
    )
  ].join('\n')
})
