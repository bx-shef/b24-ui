import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { icons as bx24 } from '@bxshefby/icons-json'
import { getIcons } from '@iconify/utils'
import dictionary from '../../src/runtime/dictionary/icons'
import { fileTypeIcons } from '../../src/runtime/dictionary/file-type-icons'
import { dictionaryLegacy, legacyPath, searchGroups } from './dictionary-legacy'
import { getBundledIcons, getDictionaryIcons } from '../../src/utils/dictionary-icons'
import { isIconName } from '../../src/runtime/utils'

/**
 * The dictionary holds Iconify names of `bx24`. An unknown name renders nothing (and, in the Nuxt client
 * bundle, falls back to a request), so every one has to exist in the installed collection.
 */
const exists = (name: string) => name in bx24.icons || name in (bx24.aliases ?? {})

describe('icons dictionary names', () => {
  it('holds names or the inline brand icons only', () => {
    const inline = Object.entries(dictionary).filter(([, v]) => typeof v !== 'string').map(([k]) => k).sort()
    expect(inline).toEqual(['ClaudeIcon', 'CursorIcon', 'WindsurfIcon'])
  })

  it('every name is a safe Iconify name of `bx24` that exists in the collection', () => {
    const missing = Object.entries(dictionary)
      .filter((entry): entry is [string, string] => typeof entry[1] === 'string')
      .filter(([, name]) => !isIconName(name) || !name.startsWith('i-bx24-') || !exists(name.slice('i-bx24-'.length)))
      .map(([role, name]) => `${role}: ${name}`)
    expect(missing).toEqual([])
  })

  it('getDictionaryIcons lists every distinct name of the dictionary', () => {
    const names = getDictionaryIcons()
    expect(names.length).toBeGreaterThan(40)
    expect(names).toEqual([...new Set(Object.values(dictionary).filter((v): v is string => typeof v === 'string').map(v => v.slice(2)))].sort())
  })

  it('a missing name is caught (mutation)', () => {
    const mutated = { ...dictionary, check: 'i-bx24-outline-no-such-icon' }
    const missing = Object.values(mutated).filter((v): v is string => typeof v === 'string').filter(v => !exists(v.slice('i-bx24-'.length)))
    expect(missing).toEqual(['i-bx24-outline-no-such-icon'])
  })

  it('the registered subset includes the default and file-type icons', () => {
    const names = getBundledIcons().map(n => n.slice('bx24-'.length))
    const fileNames = Object.values(fileTypeIcons).map(name => name?.slice('i-bx24-'.length))
    expect(fileNames).toContain('file-type-typescript')
    expect(names).toEqual(expect.arrayContaining(fileNames))
    const subset = getIcons(bx24, names)
    expect(subset && Object.keys(subset.icons).sort()).toEqual([...names].sort())
    // a tiny part of the ~1.2 MB collection
    expect(JSON.stringify(subset).length).toBeLessThan(JSON.stringify(bx24).length / 5)
  })
})

describe('Nuxt client bundle', () => {
  it('the module adds the dictionary icons through `icon:clientBundleIcons`', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/module.ts'), 'utf-8')
    expect(source).toMatch(/nuxt\.hook\('icon:clientBundleIcons'/)
    expect(source).toContain('getBundledIcons()')
  })
})

describe('dictionary -> legacy component', () => {
  it('resolves the exact variant of every role', () => {
    expect(dictionaryLegacy().get('check')).toBe('@bitrix24/b24icons-vue/outline/CheckLIcon')
    expect(dictionaryLegacy().get('close')).toBe('@bitrix24/b24icons-vue/outline/CrossMIcon')
  })

  it('a name without a group fails (mutation)', () => {
    expect(() => legacyPath('outline-no-such-icon', searchGroups())).toThrow(/not in/)
    expect(() => dictionaryLegacy(`export default {\n  check: 'i-bx24-outline-no-such-icon'\n}`)).toThrow()
  })

  it('another size of the same drawing is not the icon (mutation)', () => {
    // `outline-check-m` is in the same group as `outline-check-l`, but its legacy component is `CheckMIcon`, not a size to confuse
    expect(legacyPath('outline-check-m', searchGroups())).not.toBe(legacyPath('outline-check-l', searchGroups()))
    const mutated = dictionaryLegacy(`export default {\n  check: 'i-bx24-outline-check-m'\n}`)
    expect(mutated.get('check')).not.toBe(dictionaryLegacy().get('check'))
  })
})
