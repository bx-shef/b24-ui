import { describe, it, expect } from 'vitest'
import { applyDefaultVariants, applyUnstyled } from '../../src/utils/theme'
import { getDefaultConfig } from '../../src/utils/defaults'
import fieldGroup from '../../src/runtime/theme/field-group'

describe('applyUnstyled', () => {
  it('keeps Air size tokens without retaining stylesheet classes', () => {
    const theme = {
      slots: { avatarSize: '2xs', fileSize: 'truncate', label: 'text-sm' },
      variants: { size: { sm: { leadingAvatarSize: '3xs', base: 'p-4' } } },
      compoundVariants: [{ size: 'sm', className: { base: 'p-2' } }]
    }
    const result = applyUnstyled(theme, true)
    expect(result.slots).toEqual({ avatarSize: '2xs', fileSize: '', label: '' })
    expect(result.variants.size.sm).toEqual({ leadingAvatarSize: '3xs', base: '' })
    expect(result.compoundVariants).toEqual([{ size: 'sm', className: { base: '' } }])
  })

  const theme = () => ({
    slots: {
      base: 'inline-flex rounded-md',
      label: 'truncate'
    },
    variants: {
      color: {
        primary: 'bg-primary text-inverted',
        neutral: { base: 'bg-inverted', label: 'text-default' }
      },
      size: {
        md: { base: 'px-2.5 text-sm' }
      }
    },
    compoundVariants: [
      { color: 'primary', variant: 'solid', class: 'bg-primary' },
      { size: 'md', class: { base: 'gap-1.5' } }
    ],
    defaultVariants: {
      color: 'primary',
      size: 'md'
    }
  })

  it('blanks a top-level base', () => {
    // Single-element components (e.g. Kbd, Badge, Link) have no `slots`, their
    // theme is a top-level `base` string or array.
    const stringBase = { base: 'inline-flex items-center rounded-md' }
    expect(applyUnstyled(stringBase, true)).toEqual({ base: '' })
    expect(stringBase.base).toBe('inline-flex items-center rounded-md')

    expect(applyUnstyled({ base: ['flex', 'transition-colors'] }, true)).toEqual({ base: '' })
  })

  it('does not mutate the input theme', () => {
    // Object-shaped themes are shared module exports: blanking in place would
    // blank every later read within the same process.
    const input = theme()
    const snapshot = JSON.parse(JSON.stringify(input))

    const result = applyUnstyled(input, true)

    expect(result).not.toBe(input)
    expect(input).toEqual(snapshot)
  })

  it('returns the theme untouched when unstyled is falsy', () => {
    const input = theme()
    expect(applyUnstyled(input, false)).toBe(input)
    expect(applyUnstyled(input, undefined)).toBe(input)
    expect(input).toEqual(theme())
  })

  it('blanks every slot class but keeps the slot keys', () => {
    const result = applyUnstyled(theme(), true)
    expect(result.slots).toEqual({ base: '', label: '' })
  })

  it('blanks variant classes in both string and slot-object forms', () => {
    const result = applyUnstyled(theme(), true)
    expect(result.variants.color.primary).toBe('')
    expect(result.variants.color.neutral).toEqual({ base: '', label: '' })
    expect(result.variants.size.md).toEqual({ base: '' })
  })

  it('blanks compoundVariants classes but keeps the selectors', () => {
    const result = applyUnstyled(theme(), true)
    expect(result.compoundVariants).toEqual([
      { color: 'primary', variant: 'solid', class: '' },
      { size: 'md', class: { base: '' } }
    ])
  })

  it('preserves defaultVariants and variant keys so props still validate', () => {
    const result = applyUnstyled(theme(), true)
    expect(result.defaultVariants).toEqual({ color: 'primary', size: 'md' })
    expect(Object.keys(result.variants)).toEqual(['color', 'size'])
    expect(Object.keys(result.variants.color)).toEqual(['primary', 'neutral'])
  })
})

describe('applyDefaultVariants', () => {
  it('isolates size and Air color changes across builds sharing one export', () => {
    const theme = Object.freeze({ defaultVariants: Object.freeze({ color: 'air-primary', size: 'md' }) })
    const first = applyDefaultVariants(theme, { size: 'lg', color: 'air-secondary' })
    const second = applyDefaultVariants(theme, { size: 'sm' })
    expect(first.defaultVariants).toEqual({ color: 'air-secondary', size: 'lg' })
    expect(second.defaultVariants).toEqual({ color: 'air-primary', size: 'sm' })
    expect(theme.defaultVariants).toEqual({ color: 'air-primary', size: 'md' })
  })

  it('rewrites a size default the module option was meant to reach', () => {
    const result = applyDefaultVariants(fieldGroup, { size: 'lg' })
    expect(result.defaultVariants.size).toBe('lg')
  })

  it('does nothing to a theme that declares no defaultVariants', () => {
    // The guard is `result.defaultVariants?.size === 'md'`: a theme without the
    // block is skipped outright, which is why `fieldGroup` had to grow one for
    // `ui.theme.defaultVariants.size` to apply to it at all.
    const sizedButUndeclared = { base: 'relative', variants: { size: { sm: '', md: '', lg: '' } } }
    expect(applyDefaultVariants(sizedButUndeclared, { size: 'lg' })).toEqual(sizedButUndeclared)
  })

  it('leaves a non-canonical default alone', () => {
    // Only the library-wide defaults (`md`, `air-primary`) are treated as
    // "unset"; a theme that deliberately pins another value keeps it.
    const pinned = { variants: { size: { sm: '', xl: '' } }, defaultVariants: { size: 'xl', color: 'air-secondary' } }
    const result = applyDefaultVariants(pinned, { size: 'sm', color: 'air-primary' })
    expect(result.defaultVariants).toEqual({ size: 'xl', color: 'air-secondary' })
  })
})

it('keeps supported Air defaults when a global choice is unavailable', () => {
  const theme = { variants: { size: { md: '' }, color: { 'air-primary': '' } }, defaultVariants: { size: 'md', color: 'air-primary' } }
  expect(applyDefaultVariants(theme, { size: 'xl', color: 'air-secondary' }).defaultVariants).toEqual(theme.defaultVariants)
})

it('passes custom choices to the runtime where application variants are known', () => {
  const config = getDefaultConfig({ defaultVariants: { color: 'brand' } })
  expect(config.defaultVariants?.color).toBe('brand')
})
