import { zlibSync, strToU8, strFromU8 } from 'fflate'

/** Часть публичных настроек сайта (`runtimeConfig.public`), нужная для адреса песочницы. */
export interface PlaygroundSite {
  /** Путь сайта на домене (`NUXT_PUBLIC_BASE_URL`): пусто или `/путь`, без слэша на конце. */
  baseUrl?: string
}

/**
 * Адрес песочницы относительно сайта: `<baseUrl>/play/`.
 *
 * Песочница лежит на `/play/` того же сервера (deploy/docs/Dockerfile), поэтому адрес без домена: он не зависит
 * от `SITE_URL` сборки и верен на любом домене и на localhost (как адрес iframe примеров, `${baseUrl}/examples/…`).
 */
export function getPlaygroundBase(site: PlaygroundSite = {}): string {
  const base = (site.baseUrl ?? '').replace(/\/+$/, '')
  return `${base}/play/`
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

/** A single-file Vue preview cannot load the host app's server APIs or sibling files. */
export function getExamplePlaygroundUrl(code: string, site: PlaygroundSite = {}): string | null {
  const script = code.match(/<script\b[^>]*>([\s\S]*?)<\/script>/i)?.[1] ?? ''
  if (/\b(?:useAppConfig|useRuntimeConfig|use(?:Lazy)?(?:AsyncData|Fetch)|useNuxtApp|queryCollection)\s*[(<]/.test(script)) return null
  if (/\bfrom\s*['"](?:\.{1,2}\/|~\/|@\/|#)/.test(script)) return null
  return getPlaygroundUrl(code, site)
}
