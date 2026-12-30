import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { showcaseMarkdownLinks, showcaseRel } from '../../docs/shared/showcase-links'
import { checkCover, readShowcase } from '../../docs/utils/showcase'

const root = resolve(__dirname, '../../showcase')
const components = resolve(__dirname, '../../docs/content/docs/2.components')
const sample = {
  id: 'demo', name: 'Заявка', author: 'Команда', category: 'business', url: 'https://example.org/tool',
  summary: 'Клиент отправляет заявку.', usage: 'B24Button отправляет форму.', components: ['B24Button'],
  package: '@bxshefby/b24ui-nuxt', version: '3.2.0', alt: 'Форма новой заявки'
}

it('validates every published case and fully decodes each cover', async () => {
  const entries = readShowcase(root, components)
  for (const item of entries) {
    await checkCover(join(root, item.id, 'cover.webp'))
  }
})

describe('showcase submissions', () => {
  let dir: string
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'showcase-'))
  })
  afterEach(() => {
    rmSync(dir, { recursive: true, force: true })
  })

  function submit(change: object, folder = 'demo') {
    const path = join(dir, folder)
    mkdirSync(path)
    writeFileSync(join(path, 'case.json'), JSON.stringify({ ...sample, ...change }))
    writeFileSync(join(path, 'cover.webp'), 'bad')
  }

  it('keeps both links of a community submission untrusted even with a copied author', () => {
    submit({ author: 'БэИксШефБай', repository: 'https://github.com/example/demo' })
    const [entry] = readShowcase(dir, components)
    expect(showcaseMarkdownLinks(entry!, 'https://docs.example.org/')).toEqual(['[Сайт и материалы проекта](https://docs.example.org/showcase/demo/)'])
    expect(showcaseRel(entry!)).toBe('ugc nofollow noopener noreferrer')
  })

  it('requires the exact reviewed destinations for a first-party case', () => {
    const entry = { id: 'ai-connect', url: 'https://aiconnect.bx-shef.by/', repository: 'https://github.com/bx-shef/aiconnect' }
    expect(showcaseRel(entry)).toBe('noopener noreferrer')
    expect(showcaseMarkdownLinks(entry, '')).toEqual([`[Открыть проект](${entry.url})`, `[Исходный код](${entry.repository})`])
    for (const change of [{ id: 'demo' }, { url: sample.url }, { repository: sample.url }]) {
      expect(showcaseRel({ ...entry, ...change })).toBe('ugc nofollow noopener noreferrer')
    }
    expect(showcaseRel({ id: 'tools-ai-mcp', url: 'https://mcp.bx-shef.by/', repository: sample.url })).toContain('nofollow')
  })

  it('allows removal of the final entry', () => {
    expect(readShowcase(dir, components)).toEqual([])
  })

  it('maps components to actual docs', () => {
    submit({})
    expect(readShowcase(dir, components)[0]?.components).toEqual([{ name: 'B24Button', slug: 'button' }])
  })

  it.each([
    { trusted: true }, { rel: 'follow' }, { id: 'wrong' }, { components: ['B24MissingWidget'] }, { name: '<b>HTML</b>' },
    { url: 'http://example.org' }, { url: 'https://127.1/' }, { url: 'https://test.local/' },
    { repository: 'https://example.org/?token=1' }, { screenshotOptions: {} },
    { summary: 'a'.repeat(181) }, { version: 'latest' }
  ])('rejects %j', (change) => {
    submit(change)
    expect(() => readShowcase(dir, components)).toThrow(/case.json/)
  })

  it('rejects duplicate addresses and unexpected files', () => {
    submit({})
    submit({ id: 'two', url: 'https://EXAMPLE.org/tool/' }, 'two')
    expect(() => readShowcase(dir, components)).toThrow(/url/)
    writeFileSync(join(dir, 'demo/file.txt'), '')
    expect(() => readShowcase(dir, components)).toThrow(/только/)
  })

  it('rejects malformed images, extra bytes and links', async () => {
    submit({})
    await expect(checkCover(join(dir, 'demo/cover.webp'))).rejects.toThrow(/WebP/)
    const path = join(dir, 'copy.webp')
    const truncated = Buffer.from('RIFF0000WEBPVP8 0000')
    truncated.writeUInt32LE(12, 4)
    truncated.writeUInt32LE(0, 16)
    writeFileSync(path, truncated)
    await expect(checkCover(path)).rejects.toThrow(/copy.webp/)
    writeFileSync(path, 'trailing', { flag: 'a' })
    await expect(checkCover(path)).rejects.toThrow(/WebP/)
    symlinkSync(path, join(dir, 'link.webp'))
    await expect(checkCover(join(dir, 'link.webp'))).rejects.toThrow(/файл/)
  })
})
