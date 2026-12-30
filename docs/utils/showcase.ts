import { lstatSync, readdirSync, readFileSync } from 'node:fs'
import { isIP } from 'node:net'
import { join } from 'node:path'
import sharp from 'sharp'
import { z } from 'zod'

const id = z.string().max(64).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const text = (limit: number) => z.string().min(1).max(limit).refine(
  v => v.trim() === v && !/[<>[\]`*_\\\p{Cc}\p{Cf}]/u.test(v),
  'Ожидается обычный текст без разметки'
)

// Parse only. Never fetch a URL supplied by a contributor.
const link = z.string().max(512).refine((value) => {
  if (!/^https:\/\/[a-z0-9.-]+(?:\/[\w.~/-]*)?$/i.test(value) || !URL.canParse(value)) return false
  const { hostname } = new URL(value)
  return !isIP(hostname) && /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(hostname)
    && !/\.(?:local|internal|invalid|localhost|test|example|home|lan|onion|arpa)$/.test(hostname)
}, 'Укажите прямой публичный HTTPS-адрес без параметров')

const schema = z.strictObject({
  id,
  name: text(60),
  category: z.enum(['finance', 'ai', 'developer-tools', 'business']),
  summary: text(180),
  url: link,
  author: text(80),
  package: z.enum(['@bxshefby/b24ui-nuxt', '@bitrix24/b24ui-nuxt']),
  version: z.string().regex(/^\d{1,6}\.\d{1,6}\.\d{1,6}$/),
  components: z.array(z.string().regex(/^B24[A-Z][A-Za-z0-9]+$/)).min(1).max(12),
  usage: text(600),
  alt: text(200),
  repository: link.optional()
})

function regular(path: string, limit: number) {
  const info = lstatSync(path)
  if (!info.isFile() || info.size > limit) throw new Error(`${path}: нужен обычный файл до ${limit} байт`)
  return readFileSync(path)
}

export function readShowcase(root: string, components: string) {
  if (!lstatSync(root).isDirectory()) throw new Error('showcase: нужна папка без симлинков')
  const urls = new Set<string>()
  const names = new Map(readdirSync(components).filter(s => s.endsWith('.md')).map((file) => {
    const slug = file.slice(0, -3)
    return ['b24' + slug.replaceAll('-', ''), slug] as const
  }))
  return readdirSync(root).filter(folder => folder !== 'README.md').map((folder) => {
    const dir = join(root, folder)
    try {
      id.parse(folder)
      if (!lstatSync(dir).isDirectory() || readdirSync(dir).sort().join('/') !== 'case.json/cover.webp') {
        throw new Error('Ожидаются только case.json и cover.webp без симлинков')
      }
      const entry = schema.parse(JSON.parse(regular(join(dir, 'case.json'), 16384).toString('utf8')))
      if (entry.id !== folder) throw new Error('id должен совпадать с именем папки')
      const address = new URL(entry.url).href.replace(/\/+$/, '')
      if (urls.has(address)) throw new Error('url уже есть в каталоге')
      urls.add(address)
      const components = entry.components.map((name) => {
        const slug = names.get(name.toLowerCase())
        if (!slug) throw new Error(`components: нет страницы документации для ${name}`)
        return { name, slug }
      })
      if (new Set(components.map(c => c.slug)).size !== components.length) throw new Error('components: повтор компонента')
      return { ...entry, components, host: new URL(entry.url).hostname, repositoryHost: entry.repository ? new URL(entry.repository).hostname : undefined }
    } catch (error) {
      throw new Error(`${dir}/case.json: ${error}`, { cause: error })
    }
  }).sort((a, b) => a.name.localeCompare(b.name, 'ru'))
}

export async function checkCover(path: string) {
  const data = regular(path, 500 * 1024)
  // Accept one simple WebP frame only. Extended containers can carry metadata and animation.
  if (data.length < 20 || data.toString('latin1', 0, 4) !== 'RIFF'
    || data.readUInt32LE(4) + 8 !== data.length
    || !['WEBPVP8 ', 'WEBPVP8L'].includes(data.toString('latin1', 8, 16))
    || 20 + 2 * Math.ceil(data.readUInt32LE(16) / 2) !== data.length) {
    throw new Error(`${path}: требуется статичный WebP без метаданных`)
  }
  try {
    const { info } = await sharp(data, { limitInputPixels: 1600 * 900, failOn: 'warning' }).raw().toBuffer({ resolveWithObject: true })
    if (info.width !== 1600 || info.height !== 900) throw new Error('Нужна обложка 1600 × 900')
    return data
  } catch (error) {
    throw new Error(`${path}: ${error}`, { cause: error })
  }
}
