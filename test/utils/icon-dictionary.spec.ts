import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { glob } from 'tinyglobby'
import { builtInIcons } from '../../src/runtime/dictionary/built-in-icons'
import dictionary from '../../src/runtime/dictionary/icons'

const root = process.cwd()
const read = (path: string) => readFileSync(resolve(root, path), 'utf-8')

describe('icons reach components through the dictionaries', () => {
  it('keeps the dedicated loader and selection badge exceptions', () => {
    const roles = new Set(Object.values(dictionary))
    const exceptions = Object.entries(builtInIcons).filter(([, name]) => roles.has(name))
    expect(exceptions).toEqual([
      ['loadingWait', dictionary.loading],
      ['selectionBadge', dictionary.check]
    ])
  })

  it('reads icon names from a dictionary inside runtime components', async () => {
    const components = await glob('src/runtime/components/**/*.vue', { cwd: root })
    expect(components.length).toBeGreaterThan(50)
    expect(components.filter(file => /['"]i-bx24-[\w-]+['"]/.test(read(file)))).toEqual([])
  })

  it('ships without runtime imports of the legacy icon packages', async () => {
    const files = await glob('src/**/*.{vue,ts,mjs}', { cwd: root })
    const legacy = /(?:from\s+|import\s*\(\s*|import\s*)['"]@bitrix24\/b24icons-(?:nuxt|vue)(?=[/'"])/
    expect(files.filter(file => legacy.test(read(file)))).toEqual([])

    const { dependencies } = JSON.parse(read('package.json'))
    expect(dependencies).not.toHaveProperty('@bitrix24/b24icons-nuxt')
    expect(dependencies).not.toHaveProperty('@bitrix24/b24icons-vue')
  })
})
