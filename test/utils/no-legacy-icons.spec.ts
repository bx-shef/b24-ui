import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { glob } from 'tinyglobby'

/**
 * Docs, examples and the b24-ui-nuxt skill write icons as `i-bx24-…` strings (bx-shef/b24-ui#69, #94).
 * `@bitrix24/b24icons-vue` stays only where it is the subject: the migration notes and the mapping
 * between old component names and `bx24` names. A new mention elsewhere means an icon is imported
 * as a component again (an old recipe copied back in) — add the file below only with the reason.
 */

const root = process.cwd()

const ALLOWED: Record<string, string> = {
  'docs/content/docs/1.getting-started/6.integrations/1.icons/1.nuxt.md': 'section about moving old projects, prop accepts old components',
  'docs/content/docs/1.getting-started/6.integrations/1.icons/2.vue.md': 'section about moving old projects, prop accepts old components',
  'docs/content/docs/1.getting-started/7.ai/1.mcp.md': 'MCP tool returns the old component path next to the new name',
  'docs/content/docs/1.getting-started/3.package.md': 'page about moving from the @bitrix24 package names',
  'skills/b24-ui-nuxt/SKILL.md': 'task table row: moving from old components',
  'skills/b24-ui-nuxt/references/guidelines/icons.md': 'old-component column of the popular icons and the migration section'
}

describe('no @bitrix24/b24icons-vue in docs and skills', () => {
  it('mentions the package only in allowed files', async () => {
    const files = await glob([
      'docs/content/**/*.{md,yml}',
      'docs/app/**/*.{vue,ts}',
      'skills/**/*.md'
    ], { cwd: root, ignore: ['**/node_modules/**'] })

    const found = files.filter(file => readFileSync(resolve(root, file), 'utf-8').includes('b24icons-vue'))
    expect(found.filter(file => !ALLOWED[file])).toEqual([])
  })

  it('does not keep allowed files that no longer mention it', async () => {
    const stale = Object.keys(ALLOWED).filter(file => !readFileSync(resolve(root, file), 'utf-8').includes('b24icons-vue'))
    expect(stale).toEqual([])
  })

  it('never imports an icon component', async () => {
    const files = await glob(['docs/content/**/*.{md,yml}', 'docs/app/**/*.{vue,ts}', 'skills/**/*.md'], { cwd: root, ignore: ['**/node_modules/**'] })
    const imports = files.filter(file => /^\s*import\s.+from\s+'@bitrix24\/b24icons-vue\//m.test(readFileSync(resolve(root, file), 'utf-8')))
    expect(imports.filter(file => !file.endsWith('icons.md'))).toEqual([])
  })
})
