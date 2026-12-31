import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import iconMap from '../../.sync/icon-map.json'
import { getBundledIcons } from '../../src/utils/dictionary-icons'
import dictionary from '../../src/runtime/dictionary/icons'

/**
 * Guards `.sync/icon-map.json`, the table a porter reads when an upstream diff
 * hardcodes a literal `i-lucide-*` name.
 *
 * It exists because the table rots silently. The runtime never reads it,
 * and a wrong entry surfaces only as the wrong glyph in whatever
 * gets ported next — which is how it came to map `i-lucide-check` to
 * `main/CheckIcon` and `i-lucide-minus` to `actions/Minus20Icon`, where
 * `src/runtime/dictionary/icons.ts` maps those roles to `i-bx24-outline-check-l`
 * and `i-bx24-actions-minus-30`.
 *
 * What it does NOT guard: whether an entry is still what upstream means today.
 * The derivation below is a point-in-time read of upstream's `src/runtime/theme/icons.ts`;
 * if upstream renames a default, every assertion here still passes and the row
 * just goes stale. Re-verification happens when a port touches that key.
 */

const entries = Object.entries(iconMap).filter(([key]) => !key.startsWith('$'))

/**
 * The derived half of the map: upstream's `i-lucide-*` name -> the semantic key
 * both projects define for it (`src/runtime/theme/icons.ts` upstream,
 * `src/runtime/dictionary/icons.ts` here).
 *
 * This is what makes the map checkable rather than a list of opinions. Without
 * it, pointing `i-lucide-check` at some *other* icon the dictionary genuinely
 * uses passes every other assertion in this file.
 *
 * Rows deliberately absent are the judgement calls, listed in the map's own
 * `$schema-note`: `circle-x`, `refresh-cw`, `terminal`, and the
 * five that predate the derivation.
 */
const DERIVED_FROM_KEY: Record<string, string> = {
  'i-lucide-arrow-down': 'arrowDown',
  'i-lucide-arrow-left': 'arrowLeft',
  'i-lucide-arrow-right': 'arrowRight',
  'i-lucide-arrow-up': 'arrowUp',
  'i-lucide-arrow-up-right': 'external',
  'i-lucide-check': 'check',
  'i-lucide-chevron-down': 'chevronDown',
  'i-lucide-chevron-left': 'chevronLeft',
  'i-lucide-chevron-right': 'chevronRight',
  'i-lucide-chevron-up': 'chevronUp',
  'i-lucide-chevrons-left': 'chevronDoubleLeft',
  'i-lucide-chevrons-right': 'chevronDoubleRight',
  'i-lucide-circle-check': 'success',
  'i-lucide-circle-alert': 'caution',
  'i-lucide-copy': 'copy',
  'i-lucide-copy-check': 'copyCheck',
  'i-lucide-ellipsis': 'ellipsis',
  'i-lucide-eye': 'eye',
  'i-lucide-eye-off': 'eyeOff',
  'i-lucide-file': 'file',
  'i-lucide-folder': 'folder',
  'i-lucide-folder-open': 'folderOpen',
  'i-lucide-grip-vertical': 'drag',
  'i-lucide-hash': 'hash',
  'i-lucide-info': 'info',
  'i-lucide-lightbulb': 'tip',
  'i-lucide-loader-circle': 'loading',
  'i-lucide-menu': 'menu',
  'i-lucide-minus': 'minus',
  'i-lucide-monitor': 'system',
  'i-lucide-moon': 'dark',
  'i-lucide-panel-left-close': 'panelClose',
  'i-lucide-panel-left-open': 'panelOpen',
  'i-lucide-pencil': 'edit',
  'i-lucide-plus': 'plus',
  'i-lucide-rotate-ccw': 'reload',
  'i-lucide-search': 'search',
  'i-lucide-square': 'stop',
  'i-lucide-star': 'star',
  'i-lucide-sun': 'light',
  'i-lucide-trash': 'trash',
  'i-lucide-triangle-alert': 'warning',
  'i-lucide-upload': 'upload',
  'i-lucide-x': 'close'
}

/**
 * Map values that no file under `src/` imports. Each predates the derivation
 * and matches no key on either side, so nothing in the tree can vouch for it;
 * they are kept only because a docs port could still meet the literal. A
 * closed set — a new entry belongs in the dictionary or in `src/`, not here.
 */
const UNUSED_BY_SRC = new Set([
  'i-bx24-main-activity',
  'i-bx24-actions-arrow-to-the-top',
  'i-bx24-main-home-page',
  'i-bx24-main-settings',
  'i-bx24-common-b24-user'
])

/**
 * Map values chosen for the docs, not for `src/`: literals nuxt/ui writes into the
 * `items` of its `::component-code` blocks (`i-lucide-calendar`, `i-lucide-map-pin`…),
 * ported in «иконки в блоках кода как у nuxt/ui». Picked by meaning from
 * `@bxshefby/icons-json`; `test/utils/docs-code-icons.spec.ts` checks the docs side.
 * A closed set too — a new docs literal adds its row here in the same commit.
 */
const DOCS_EXAMPLES = new Set([
  'i-bx24-editor-font-size',
  'i-bx24-main-document',
  'i-bx24-main-open-book',
  'i-bx24-main-play-circle',
  'i-bx24-main-rocket',
  'i-bx24-main-settings',
  'i-bx24-main-video-1',
  'i-bx24-main-window',
  'i-bx24-outline-add-person',
  'i-bx24-outline-align-center',
  'i-bx24-outline-align-left',
  'i-bx24-outline-align-right',
  'i-bx24-outline-bold',
  'i-bx24-outline-box',
  'i-bx24-outline-calendar',
  'i-bx24-outline-card',
  'i-bx24-outline-circle-plus',
  'i-bx24-outline-clock',
  'i-bx24-outline-cloud-download',
  'i-bx24-outline-cloud',
  'i-bx24-outline-contrast',
  'i-bx24-outline-database',
  'i-bx24-outline-delivery',
  'i-bx24-outline-edit-l',
  'i-bx24-outline-headset',
  'i-bx24-outline-italic',
  'i-bx24-outline-link',
  'i-bx24-outline-location',
  'i-bx24-outline-lock-l',
  'i-bx24-outline-log-out',
  'i-bx24-outline-mail',
  'i-bx24-outline-map',
  'i-bx24-outline-message',
  'i-bx24-outline-music',
  'i-bx24-outline-palette',
  'i-bx24-outline-question',
  'i-bx24-outline-share',
  'i-bx24-outline-smile',
  'i-bx24-outline-three-persons',
  'i-bx24-outline-underline',
  'i-bx24-outline-upload'
])

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf-8')

const dictionaryRoles = new Map(Object.entries(dictionary)
  .filter(([, icon]) => typeof icon === 'string' && icon.startsWith('i-bx24-')))
const usedInSrc = new Set(getBundledIcons().map(name => `i-${name}`))
const collection = JSON.parse(read('node_modules/@bxshefby/icons-json/icons.json'))

describe('icon-map', () => {
  it('parses a non-trivial map', () => {
    // Every assertion below passes vacuously on an empty map.
    expect(entries.length).toBeGreaterThan(20)
  })

  it('parses a non-trivial dictionary', () => {
    // Likewise: a regex that stopped matching would silently empty these.
    const named = [...read('src/runtime/dictionary/icons.ts').matchAll(/^ {2}\w+:\s*'i-bx24-/gm)].length
    expect(dictionaryRoles.size).toBe(named)
    expect(named).toBeGreaterThan(40)
  })

  it('maps only `i-lucide-*` names', () => {
    expect(entries.filter(([key]) => !key.startsWith('i-lucide-')).map(([key]) => key)).toEqual([])
  })

  it('is sorted, so a new entry lands where a reader looks for it', () => {
    const keys = entries.map(([key]) => key)
    expect(keys).toEqual([...keys].sort())
  })

  it('has no duplicate key in the source file', () => {
    // The JSON import silently keeps the last of two identical keys, so a bad
    // merge could drop a correct value with no signal here.
    const keys = [...read('.sync/icon-map.json').matchAll(/^\s*"(i-lucide-[^"]+)":/gm)].map(m => m[1]!)
    expect([...new Set(keys.filter((key, index) => keys.indexOf(key) !== index))]).toEqual([])
  })

  it.each(entries)('%s resolves to a bx24 icon', (_key, name) => {
    expect(name).toMatch(/^i-bx24-[a-z0-9-]+$/)
    const icon = name.slice('i-bx24-'.length)
    expect(Object.hasOwn(collection.icons, icon) || Object.hasOwn(collection.aliases ?? {}, icon)).toBe(true)
  })

  it('gives every derived name the icon its semantic key resolves to', () => {
    // The check with teeth. A value can be a real icon, and one the library
    // genuinely uses, and still be the wrong icon for this name.
    const wrong = Object.entries(DERIVED_FROM_KEY)
      .filter(([lucide, key]) => iconMap[lucide as keyof typeof iconMap] !== dictionaryRoles.get(key))
      .map(([lucide, key]) => `${lucide}: ${iconMap[lucide as keyof typeof iconMap] ?? '(absent)'} (key \`${key}\` resolves to ${dictionaryRoles.get(key) ?? '(absent)'})`)

    expect(wrong).toEqual([])
  })

  it('keeps the derived half complete', () => {
    // A derived row quietly disappearing is as wrong as a bad value, and the
    // assertion above only walks the rows that are present.
    const missing = Object.keys(DERIVED_FROM_KEY).filter(lucide => !(lucide in iconMap)).sort()
    expect(missing).toEqual([])
  })

  it('references only icons the library itself uses', () => {
    const strays = entries
      .filter(([, path]) => !usedInSrc.has(path) && !UNUSED_BY_SRC.has(path) && !DOCS_EXAMPLES.has(path))
      .map(([key, path]) => `${key}: ${path}`)
      .sort()

    // Named rather than counted — the failure has to say which entry drifted.
    expect(strays).toEqual([])
  })
})
