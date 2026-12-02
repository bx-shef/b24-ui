import { markRaw } from 'vue'

const _cache = new Map<string, any>()

/**
 * Разбор markdown с кешем на процесс (сервер) или вкладку (браузер).
 *
 * `highlight: false` — без подсветки Shiki: код остаётся одним текстовым узлом в `<pre><code>`
 * (те же обёртки, высота и копирование). Так CodeMarkdown рисует на сервере скрытый вариант
 * кода (Vue при выбранном Nuxt), а подсветку получает в браузере, когда вариант виден.
 */
export async function cachedParseMarkdown(markdown: string, options: { highlight?: boolean } = {}) {
  const highlight = options.highlight !== false
  const key = highlight ? markdown : `\0plain\0${markdown}`
  const cached = _cache.get(key)
  if (cached) return cached

  const result = markRaw(await parseMarkdown(markdown, highlight ? {} : { highlight: false }))
  _cache.set(key, result)
  return result
}
