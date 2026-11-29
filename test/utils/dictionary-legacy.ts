import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * Maps a dictionary role (`check`) to the `@bitrix24/b24icons-vue` component of the very same
 * variant of the icon the dictionary names (`i-bx24-outline-check-l` -> `outline/CheckLIcon`),
 * through the `legacy` lists of `@bxshefby/icons-json`. Exact: another size of the same drawing
 * (`outline-check-m`) is a different icon here.
 */

interface Group { variants: { name: string }[], legacy: string[] }

/** Variants whose legacy component is named differently; each with the reason. */
export const LEGACY_EXCEPTIONS: Record<string, string> = {
  'actions-double-chevrons-left': 'actions/DoubleShevronsLeftIcon', // the legacy component name has a typo (Shevrons)
  'actions-double-chevrons-right': 'actions/DoubleShevronsRightIcon', // same typo
  'button-dots-black': 'button/DotsIcon' // the legacy component has no colour suffix
}

const norm = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '')

export function legacyPath(name: string, groups: Group[]): string {
  const group = groups.find(g => g.variants.some(v => v.name === name))
  if (!group) throw new Error(`\`${name}\` is not in @bxshefby/icons-json search.json`)
  const exact = LEGACY_EXCEPTIONS[name] && group.legacy.includes(LEGACY_EXCEPTIONS[name])
    ? [LEGACY_EXCEPTIONS[name]]
    : group.legacy.filter(l => norm(l.replace(/Icon$/, '')) === norm(name))
  if (exact.length !== 1) throw new Error(`\`${name}\`: no single legacy component of exactly this variant (${group.legacy.join(', ')})`)
  return `@bitrix24/b24icons-vue/${exact[0]}`
}

export function searchGroups(): Group[] {
  return JSON.parse(readFileSync(resolve(process.cwd(), 'node_modules/@bxshefby/icons-json/search.json'), 'utf-8')).groups
}

/** Role -> exact legacy path, for every `i-bx24-…` entry of `export default` in `dictionary/icons.ts`. */
export function dictionaryLegacy(source = readFileSync(resolve(process.cwd(), 'src/runtime/dictionary/icons.ts'), 'utf-8')): Map<string, string> {
  const groups = searchGroups()
  const body = source.slice(source.indexOf('export default {'))
  return new Map(
    [...body.matchAll(/^ {2}(\w+):\s*'i-bx24-([^']+)'/gm)].map(([, key, name]) => [key!, legacyPath(name!, groups)] as [string, string])
  )
}
