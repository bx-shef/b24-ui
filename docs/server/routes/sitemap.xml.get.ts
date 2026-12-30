import { queryCollection } from '@nuxt/content/server'
import { showcaseListed } from '../../shared/showcase'

function xmlEscape(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
}

// const DOMAIN = 'https://bitrix24.github.io/b24ui'

/**
 * Pages outside the `docs` collection that search engines should know about.
 * `/dev-request/` is left out on purpose: it is `noindex`.
 */
const SITE_PAGES = ['/', '/templates/', '/vibecoding/']

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const baseUrl = `${config.public.canonicalUrl}${config.public.baseUrl}`

  const pages = await queryCollection(event, 'docs')
    .select('path')
    .where('extension', '=', 'md')
    .where('path', 'NOT LIKE', '%/.navigation')
    .order('path', 'ASC')
    .all()

  const showcasePaths = showcaseListed && config.public.showcase.length
    ? ['/showcase/', ...config.public.showcase.map(item => `/showcase/${item.id}/`)]
    : []

  // No `<lastmod>`: this route runs as a serverless function (no git, no source files) so a
  // truthful per-page date is unavailable, and a uniform build date is a signal search engines
  // learn to ignore. Omitting it lets them rely on their own crawl history instead.
  const urls = [...SITE_PAGES, ...showcasePaths, ...pages.map(page => `${page.path}/`)].map(path =>
    `  <url>\n    <loc>${xmlEscape(`${baseUrl}${path}`)}</loc>\n  </url>`
  ).join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`

  setResponseHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
  return xml
})
