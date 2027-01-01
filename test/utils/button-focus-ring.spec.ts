import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it, expect } from 'vitest'

/**
 * B24Button shows a keyboard focus ring for every colour (#130).
 *
 * The base slot used to carry `focus:outline-none` next to
 * `focus-visible:outline-2`, and coloured the outline with
 * `--ui-btn-background` — transparent for `air-tertiary*`, so the ring was
 * invisible exactly where the button has no surface of its own. The ring now
 * reads the focus token (PORTING.md §2) and nothing switches the outline off.
 * happy-dom resolves neither custom properties nor contrast, so a snapshot
 * cannot see this; the class list is read as text.
 */
const source = readFileSync(join(process.cwd(), 'src/runtime/theme/button.ts'), 'utf8')
  .split('\n')
  .map(line => line.replace(/(?<!:)\/\/.*$/, ''))
  .join('\n')

describe('B24Button focus ring', () => {
  it('never switches the outline off beside a focus-visible outline', () => {
    expect(source).toContain('focus-visible:outline-[length:var(--b24ui-focus-width,2px)]')
    expect(source).not.toMatch(/focus:outline-none/)
    expect(source).not.toMatch(/focus-visible:outline-none/)
  })

  it('colours the ring by the focus token, not by the button surface', () => {
    expect(source).toContain('focus-visible:outline-(--ui-color-design-outline-focused-stroke)')
    // `--ui-btn-background` is transparent for air-tertiary*.
    expect(source).not.toMatch(/focus-visible:outline-\(--ui-btn-/)
  })
})
