import { zlibSync, strToU8, strFromU8 } from 'fflate'

/** Часть публичных настроек сайта (`runtimeConfig.public`), нужная для адреса песочницы. */
export interface PlaygroundSite {
  /** Адрес сайта из сборки (`NUXT_PUBLIC_SITE_URL`), без слэша на конце. */
  siteUrl?: string
  /** Путь сайта на домене (`NUXT_PUBLIC_BASE_URL`): пусто или `/путь`, без слэша на конце. */
  baseUrl?: string
}

/**
 * Адрес песочницы самого сайта: `<siteUrl><baseUrl>/play/`.
 *
 * Песочница (`playgrounds/repl`) лежит на `/play/` того же сайта (deploy/docs/Dockerfile), поэтому берём адрес сайта
 * (`siteUrl`), а не `canonicalUrl`: canonical нужен поисковикам и может указывать на другой домен, а песочница
 * живёт там, где открыта документация.
 */
export function getPlaygroundBase(site: PlaygroundSite = {}): string {
  const origin = (site.siteUrl ?? '').replace(/\/+$/, '')
  const base = (site.baseUrl ?? '').replace(/\/+$/, '')
  return `${origin}${base}/play/`
}

/**
 * Serializes Vue SFC code into a URL of the site's own playground (`<site>/play/#…`).
 * Uses the same encoding format as @vue/repl (fflate zlib + base64).
 */
export function getPlaygroundUrl(code: string, site: PlaygroundSite = {}): string {
  const files = JSON.stringify({ 'App.vue': code })
  const buffer = strToU8(files)
  const zipped = zlibSync(buffer, { level: 9 })
  const binary = strFromU8(zipped, true)
  return `${getPlaygroundBase(site)}#${btoa(binary)}`
}
