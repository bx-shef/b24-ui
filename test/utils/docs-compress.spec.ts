import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

// Lighthouse на проде (29.11): ответы без сжатия (−6,8 МБ на странице Button)
// и prefetch payload'ов всех видимых ссылок меню (sidebar — 1 МБ).
describe('docs: сжатие и prefetch', () => {
  const config = readFileSync(resolve(process.cwd(), 'docs/nuxt.config.ts'), 'utf-8')

  it('Nitro сжимает статику сам (gzip и brotli)', () => {
    expect(config).toMatch(/compressPublicAssets: \{ gzip: true, brotli: true \}/)
  })

  it('ссылки подгружают payload по взаимодействию, а не по видимости', () => {
    expect(config).toMatch(/prefetchOn: \{ visibility: false, interaction: true \}/)
  })
})
