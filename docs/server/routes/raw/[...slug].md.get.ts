import type { ShowcaseEntry } from '../../../shared/showcase'
import { showcaseMarkdownLinks } from '../../../shared/showcase-links'
import { withLeadingSlash } from 'ufo'
import { stringify } from 'minimark/stringify'
import { queryCollection } from '@nuxt/content/server'
import type { Collections, PageCollectionItemBase } from '@nuxt/content'
import collections from '#content/manifest'
import { transformMDC } from '../../utils/transformMDC'
import { clearMD } from '../../utils/clearMD'
import { NOT_FOUND_FRONTMATTER } from '../../utils/knowledge'

// const DOMAIN = 'https://bitrix24.github.io/b24ui'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const baseUrl = `${config.public.canonicalUrl}${config.public.baseUrl}`

  const slug = getRouterParams(event)['slug.md']
  if (!slug?.endsWith('.md')) {
    setResponseStatus(event, 404)
    setResponseHeader(event, 'Content-Type', 'text/markdown; charset=utf-8')
    return `${NOT_FOUND_FRONTMATTER}\n# Page Not Found\n\nThe requested page does not exist. Browse the [sitemap](${config.public.baseUrl}/sitemap.md) to find available pages.\n`
  }

  let path = withLeadingSlash(slug.replace('.md', ''))
  if (!path.startsWith('/showcase/') && path.endsWith('/index')) {
    path = path.substring(0, path.length - 6)
  }

  if (path === '/showcase' || path.startsWith('/showcase/')) {
    const entries = config.public.showcase as ShowcaseEntry[]
    setResponseHeader(event, 'Content-Type', 'text/markdown; charset=utf-8')
    if (path === '/showcase') {
      return '# Решения на Б24 UI\n\n' + entries.map(item => `- [${item.name}](${baseUrl}/raw/showcase/${item.id}.md) — ${item.summary}`).join('\n')
    }
    const item = entries.find(entry => path === `/showcase/${entry.id}`)
    if (!item) {
      setResponseStatus(event, 404)
      return `${NOT_FOUND_FRONTMATTER}\n# Решение не найдено\n`
    }
    return [
      `# ${item.name}`, item.author, item.summary, item.usage,
      `${item.package} ${item.version}`,
      ...item.components.map(c => `[${c.name}](${baseUrl}/raw/docs/components/${c.slug}.md)`),
      ...showcaseMarkdownLinks(item, baseUrl)
    ].filter(Boolean).join('\n\n')
  }

  const _collections = Object.entries(collections as unknown as Record<string, { type: string }>)
    .filter(([_key, value]) => value.type === 'page')
    .map(([key]) => key) as string[]

  let page: PageCollectionItemBase | null = null
  for (const collection of _collections) {
    const query = queryCollection(event, collection as keyof Collections).path(path)
    if (collection === 'docs') query.where('extension', '=', 'md')
    page = await query.first() as PageCollectionItemBase | null
    if (page) break
  }

  if (!page) {
    setResponseStatus(event, 404)
    setResponseHeader(event, 'Content-Type', 'text/markdown; charset=utf-8')
    return `${NOT_FOUND_FRONTMATTER}\n# Page Not Found\n\nThe page \`${config.public.baseUrl}${path}\` does not exist. Browse the [sitemap](${config.public.baseUrl}/sitemap.md) to find available pages.\n`
  }

  const canonicalUrl = `${baseUrl}${page.path}`
  const frontmatter = [
    '---',
    `title: ${JSON.stringify(page.title || '')}`,
    `description: ${JSON.stringify(page.description || '')}`,
    `canonical_url: ${JSON.stringify(canonicalUrl)}`,
    '---',
    ''
  ].join('\n')

  setResponseHeader(event, 'Content-Type', 'text/markdown; charset=utf-8')
  setResponseHeader(event, 'Link', `<${canonicalUrl}>; rel="canonical", <${canonicalUrl}>; rel="alternate"; type="text/html"`)

  // Страницы-коллекции YAML (/templates/, /vibecoding/) — без тела Markdown: раньше здесь
  // падало с 500 на `page.body.value`. Отдаём заголовок, описание и ссылку на страницу
  if (!Array.isArray(page.body?.value) || !page.body.value.length) {
    // Каталог (/templates/) — список записей со ссылками: агенту не нужно разбирать HTML
    const items = Array.isArray((page as any).items) ? (page as any).items as Array<Record<string, any>> : []
    const list = items
      .filter(item => typeof item?.title === 'string')
      .map((item) => {
        const links = (Array.isArray(item.links) ? item.links : [])
          .filter((link: any) => typeof link?.to === 'string')
          .map((link: any) => `[${link.label || link.to}](${link.to})`)
        const head = `- **${item.title}**${item.framework ? ` (${item.framework})` : ''}${item.id ? `, id \`${item.id}\`` : ''}`
        return [head, item.description, links.join(', ')].filter(Boolean).join(' — ')
      })
    return `${frontmatter}# ${page.title || ''}\n\n> ${page.description || ''}\n\nСтраница: <${canonicalUrl}>\n\n${list.length ? `${list.join('\n')}\n\n` : ''}## Sitemap\n\nSee the full [sitemap](${config.public.baseUrl}/sitemap.md) for all pages.\n`
  }

  await transformMDC(event, page as any)

  if (page.body.value[0]?.[0] !== 'h1') {
    page.body.value.unshift(['blockquote', {}, page.description])
    page.body.value.unshift(['h1', {}, page.title])
  }

  // @see docs/server/plugins/llms.ts
  const body = clearMD(stringify({ ...page.body, type: 'minimark' }, { format: 'markdown/html' }))
  return frontmatter + body + `\n\n## Sitemap\n\nSee the full [sitemap](${config.public.baseUrl}/sitemap.md) for all pages.\n`
})
