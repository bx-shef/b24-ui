import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { glob } from 'tinyglobby'

/**
 * The b24-ui-nuxt skill teaches agents icon names of the `bx24` collection (bx-shef/b24-ui#94).
 * A made-up or renamed name renders as an empty box, not an error, so an agent copying it
 * from the skill never finds out. This checks every `i-bx24-…` / `bx24:…` name in the skill against
 * the published collection, every row of the popular-icons table against the old component it
 * names (the same drawing), and every MCP tool the skill mentions against docs/server/mcp/tools.
 *
 * `@bxshefby/icons-json` is a dependency of the docs site, hence the require from docs/.
 */

const root = process.cwd()
const require = createRequire(resolve(root, 'docs/package.json'))
const icons = (require('@bxshefby/icons-json/icons.json') as { icons: Record<string, unknown> }).icons
const groups = (require('@bxshefby/icons-json/search.json') as { groups: { variants: { name: string }[], legacy: string[] }[] }).groups

const skillDir = resolve(root, 'skills/b24-ui-nuxt')
const files = await glob('**/*.md', { cwd: skillDir })
const read = (file: string) => readFileSync(resolve(skillDir, file), 'utf-8')
const guide = read('references/guidelines/icons.md')

describe('b24-ui-nuxt skill: bx24 icons', () => {
  it('names only icons that exist in @bxshefby/icons-json', () => {
    const missing = files.flatMap(file => [...read(file).matchAll(/(?:i-bx24-|bx24:)([a-z0-9]+(?:-[a-z0-9]+)*)/g)]
      .map(m => m[1]!)
      .filter(name => !icons[name])
      .map(name => `${file}: ${name}`))
    expect(missing).toEqual([])
  })

  it('pairs each popular icon with the old component of the same drawing', () => {
    const rows = [...guide.matchAll(/^\| [^|]+ \| (`i-bx24-.+?) \| (`.+?) \|$/gm)]
    expect(rows.length).toBeGreaterThan(20)
    for (const [row, names, components] of rows) {
      const bx24 = [...names!.matchAll(/i-bx24-([a-z0-9-]+[a-z0-9])/g)].map(m => m[1]!)
      const legacy = [...components!.matchAll(/`([\w-]+\/\w+Icon)`/g)].map(m => m[1]!)
      expect(legacy.length, row).toBe(bx24.length)
      bx24.forEach((name, i) => {
        const group = groups.find(g => g.variants.some(v => v.name === name))
        expect(group?.legacy, `${name} ↔ ${legacy[i]}`).toContain(legacy[i])
      })
    }
  })

  it('mentions only MCP tools the docs server has', async () => {
    const tools = new Set((await glob('*.ts', { cwd: resolve(root, 'docs/server/mcp/tools') })).map(f => f.replace(/\.ts$/, '')))
    const mentioned = files.flatMap(file => [...read(file).matchAll(/b24-ui-(?:search|get|list)-[a-z-]*[a-z]/g)].map(m => m[0]))
    expect(mentioned.length).toBeGreaterThan(0)
    expect(mentioned.filter(name => !tools.has(name))).toEqual([])
  })
})
