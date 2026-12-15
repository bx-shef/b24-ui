import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const tokens = fileURLToPath(new URL('../../src/runtime/air-design-tokens/', import.meta.url))
const button = readFileSync(tokens + 'components/button.css', 'utf8')

describe('Air primary: контраст белой подписи (#299)', () => {
  it.each([
    '003_b24_context_light.css',
    '004_b24_context_dark.css',
    '005_b24_context_edge-light.css',
    '006_b24_context_edge-dark.css'
  ])('%s: белая подпись имеет контраст не ниже 4,5:1', (context) => {
    const css = readFileSync(tokens + 'reduced/' + context, 'utf8')
    const hue = css.match(/--ui-color-accent-main-primary-alt:\s*#([0-9a-f]{6});/i)?.[1]
    const filled = button.match(/\.ui-btn\.--air\.--style-filled \{([^}]+)/)?.[1]
    const percent = filled?.match(/--ui-btn-background: var\(--b24ui-btn-filled-background, color-mix\(in srgb, var\(--ui-color-accent-main-primary-alt\) (\d+)%, black\)\);/)?.[1]
    expect(hue).toBeDefined()
    expect(percent).toBeDefined()
    expect(css).toContain('--ui-color-design-filled-content: var(--ui-color-base-white-fixed);')
    const [red, green, blue] = [0, 2, 4].map((i) => {
      const srgb = Number.parseInt(hue!.slice(i, i + 2), 16) / 255 * Number(percent) / 100
      return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
    })
    const luminance = red! * 0.2126 + green! * 0.7152 + blue! * 0.0722
    expect(1.05 / (luminance + 0.05)).toBeGreaterThanOrEqual(4.5)
  })
})
