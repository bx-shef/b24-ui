import { linkedExample } from '../../docs/app/utils/play-projects'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { parse } from 'yaml'
import { addVueImports } from '../../docs/app/utils/vue-imports'
import { getExamplePlaygroundUrl } from '../../docs/app/utils/playground'

it('accounts for each visible component-example missing a Play link, including reused examples', () => {
  const root = 'docs/app/components/content/examples'
  const pages = 'docs/content/docs/2.components'
  const sources = new Map(readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter(file => file.endsWith('.vue'))
    .map(file => [file.split(/[/\\]/).at(-1)!.slice(0, -4).toLowerCase(), file]))
  const exceptions: string[] = []
  for (const page of readdirSync(pages).filter(file => file.endsWith('.md'))) {
    const content = readFileSync(join(pages, page), 'utf8')
    const blocks = content.matchAll(/^[ \t]*:+component-example\b([^\r\n]*)(?:\r?\n[ \t]*---\r?\n([\s\S]*?)^[ \t]*---[ \t]*\r?$)?/gm)
    for (const match of blocks) {
      const { name, preview } = match[2] ? parse(match[2]) : { name: match[1]?.match(/\bname=["']([^"']+)["']/)?.[1] }
      if (!name) throw new Error(`${page}: unrecognised component-example`)
      if (preview === false) continue
      const file = sources.get(name.replaceAll('-', '').toLowerCase())
      if (!file) throw new Error(`${page}: missing example ${name}`)
      const code = addVueImports(readFileSync(join(root, file), 'utf8'))
      if (getExamplePlaygroundUrl(code) || linkedExample(name, readFileSync(join(root, file), 'utf8'))) continue
      const dependencies = [
        ...Array.from(code.matchAll(/\b(useAppConfig|useRuntimeConfig|use(?:Lazy)?(?:AsyncData|Fetch)|useNuxtApp|queryCollection)\s*[(<]/g), m => m[1]),
        ...Array.from(code.matchAll(/\bfrom\s*['"]((?:\.{1,2}\/|~\/|@\/|#)[^'"]*)/g), m => m[1])
      ]
      expect(dependencies.length, file).toBeGreaterThan(0)
      exceptions.push(`${page.slice(0, -3)} / ${name} / ${dependencies.join(', ')}`)
    }
  }
  const expected: string[][] = JSON.parse(readFileSync('test/smoke/play-exceptions.json', 'utf8'))
  expect(exceptions.sort()).toEqual(expected.map(entry => entry.join(' / ')).sort())
})
