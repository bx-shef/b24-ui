import type { Link } from '@unhead/vue'
import { withoutTrailingSlash, withTrailingSlash, joinURL } from 'ufo'
import type { MaybeRefOrGetter } from 'vue'
import { toValue } from 'vue'

export function useCanonical(markdownAlternate?: MaybeRefOrGetter<string | undefined>) {
  const route = useRoute()
  // const site = useSiteConfig()
  const config = useRuntimeConfig()

  useHead({
    link: computed(() => {
      const siteUrl = withoutTrailingSlash(`${config.public.canonicalUrl}${config.public.baseUrl}`)
      const pathNormal = withTrailingSlash(route.path)

      // const url = withoutTrailingSlash(`${config.public.canonicalUrl}${config.public.baseUrl}`)
      // const path = route.path === '/' ? '' : route.path.replace(/\/$/, '')

      // Склейка строкой, не joinURL: joinURL отбрасывает «/» главной, и canonical главной выходил без слеша,
      // а в sitemap.xml — со слешем (контракт сайтов, bx-shef/b24-ui#193).
      const links: Link[] = [
        { rel: 'canonical', href: `${siteUrl}${pathNormal}` }
      ]

      const md = toValue(markdownAlternate)
      if (md) {
        links.push({ rel: 'alternate', type: 'text/markdown', href: joinURL(siteUrl, md) })
      }

      return links
    })
  })

  // og:url — тот же адрес, что canonical (#116, SEO)
  useSeoMeta({
    ogUrl: () => `${withoutTrailingSlash(`${config.public.canonicalUrl}${config.public.baseUrl}`)}${withTrailingSlash(route.path)}`
  })
}
