import { describe, expect, it } from 'vitest'
import { describeComponentTheme, themeKey } from '../../docs/server/utils/componentTheme'

const theme = {
  slots: { base: ['px-[var(--b24ui-gutter,var(--spacing-sm))]', 'text-(--ui-color)'], label: '' },
  variants: {
    color: { primary: '--style-filled' },
    disabled: { true: { base: 'opacity-[var(--b24ui-disabled-opacity,30%)]' }, false: '' }
  },
  defaultVariants: { color: 'primary' },
  compoundVariants: [[{ color: 'primary', disabled: true, class: { label: '[--label:var(--text)]' } }]]
}

describe('MCP Air theme', () => {
  it('resolves acronym keys from the generated exports only', () => {
    const themes = { pageCTA: {}, button: {} }
    for (const name of ['B24PageCTA', 'page-cta', 'b24-page-cta']) {
      expect(themeKey(themes, name)).toBe('pageCTA')
    }
    expect(themeKey(themes, 'constructor')).toBeUndefined()
  })

  it('reports literal data slots and reads compact variant classes for variables', () => {
    const result = describeComponentTheme(theme, ['base'])
    expect(result?.slots.base?.dataSlot).toBe('base')
    expect(result?.slots.label).toEqual({ class: '' })
    expect(result?.variants.disabled).toEqual([true, false])
    expect(result?.defaultVariants).toEqual(theme.defaultVariants)
    expect(result?.compoundVariants).toEqual(theme.compoundVariants.flat())
    expect(result?.cssVariables).toEqual({
      reads: ['--b24ui-disabled-opacity', '--b24ui-gutter', '--spacing-sm', '--text', '--ui-color'],
      sets: ['--label']
    })
  })

  it('maps string variants to base and preserves per-slot variants', () => {
    expect(describeComponentTheme(theme, [], true)?.variants).toEqual({
      color: { primary: { base: '--style-filled' } },
      disabled: { true: theme.variants.disabled.true, false: {} }
    })
    expect(describeComponentTheme(undefined, [])).toBeUndefined()
    expect(describeComponentTheme({}, [])).toBeUndefined()
  })
})
