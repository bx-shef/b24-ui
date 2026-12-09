import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

/**
 * bx-shef/b24-ui#313: `body` must take its text colour from the theme token, otherwise unstyled
 * text stays browser-black and disappears on the dark theme.
 */
const root = resolve(__dirname, '../..')
const css = readFileSync(resolve(root, 'src/runtime/index.css'), 'utf8')

describe('body text colour (#313)', () => {
  it('sets color on body inside @layer base via a themed token', () => {
    const base = css.slice(css.indexOf('@layer base'), css.indexOf('@layer theme'))
    const rule = [...base.matchAll(/(?:^|\n)\s*body\s*\{([^}]*)\}/g)].map(m => m[1]).join('\n')

    expect(rule).toMatch(/color:\s*var\(--ui-color-base-1\)/)
  })

  it('the token has a value in every color-mode context', () => {
    for (const f of ['003_b24_context_light', '004_b24_context_dark', '005_b24_context_edge-light', '006_b24_context_edge-dark']) {
      const tokens = readFileSync(resolve(root, `src/runtime/air-design-tokens/${f}.css`), 'utf8')

      expect(tokens).toMatch(/--ui-color-base-1:\s*#/)
    }
  })
})
