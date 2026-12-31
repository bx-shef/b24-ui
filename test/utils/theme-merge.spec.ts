import { afterEach, describe, expect, it, vi } from 'vitest'

describe('theme merger settings', () => {
  afterEach(() => {
    vi.doUnmock('#build/app.config')
    vi.doUnmock('tailwind-merge')
    vi.resetModules()
  })

  async function render(settings: Record<string, unknown>, base = 'p-2 p-4 style-filled style-filled-alert sample-a sample-b') {
    vi.resetModules()
    vi.doMock('#build/app.config', () => ({ default: { b24ui: { tv: settings } } }))
    const { tv } = await import('../../src/runtime/utils/tv')
    return tv({ slots: { base } })().base()
  }

  it.each([[0, 0], [Infinity, 25], [NaN, 25], [-1, 25]])('resolves flat cache size %s safely', async (cacheSize, expected) => {
    const merge = await vi.importActual<typeof import('tailwind-merge')>('tailwind-merge')
    const extendTailwindMerge = vi.fn(merge.extendTailwindMerge)
    vi.doMock('tailwind-merge', () => ({ ...merge, extendTailwindMerge }))
    await render({ cacheSize, mergeConfig: { cacheSize: 25 } })
    expect(extendTailwindMerge).toHaveBeenCalledWith(expect.objectContaining({ cacheSize: expected }))
  })

  it.each(['mergeConfig', 'twMergeConfig'])('extends Air through %s', async (key) => {
    const classGroups = { sample: ['sample-a', 'sample-b'] }
    expect(await render({ [key]: { classGroups } })).toBe('p-4 style-filled-alert sample-b')
  })

  it('combines aliases by group name and extends Air groups', async () => {
    const settings = {
      twMergeConfig: { extend: { classGroups: { sample: ['sample-c', 'sample-d'], extra: ['a-old', 'b-old'] } } },
      mergeConfig: { classGroups: { 'sample': ['sample-a', 'sample-b'], 'b24-colors': ['new-air'] } }
    }
    expect(await render(settings, 'a-old b-old sample-a sample-b sample-c sample-d style-filled new-air'))
      .toBe('b-old sample-b sample-c sample-d new-air')
  })

  it('keeps an explicit legacy prefix when the module supplies undefined', async () => {
    expect(await render({ twMergeConfig: { prefix: 'tw' }, mergeConfig: { prefix: undefined } }, 'p-2 p-4 tw:p-2 tw:p-4'))
      .toBe('p-2 p-4 tw:p-4')
  })

  it('accepts flat options while keeping custom groups and unprefixed consumer classes', async () => {
    const settings = { prefix: 'tw', cacheSize: 0, mergeConfig: { prefix: 'old', classGroups: { sample: ['sample-a', 'sample-b'] } } }
    const input = 'tw:p-2 tw:p-4 p-2 p-4 tw:style-filled-success tw:style-filled-alert tw:sample-a tw:sample-b'
    expect(await render(settings, input)).toBe('tw:p-4 p-2 p-4 tw:style-filled-alert tw:sample-b')
    expect(await render({ ...settings, merge: false }, input)).toBe(input)
  })

  it.each([
    ['style-filled-success', 'style-filled-alert'],
    ['edge-light', 'edge-dark'],
    ['style-blurred-bg', 'style-transparent-bg']
  ])('keeps only the last prefixed Air class for %s', async (first, last) => {
    expect(await render({ prefix: 'tw' }, `tw:flex tw:${first} tw:${last}`)).toBe(`tw:flex tw:${last}`)
  })

  it('respects explicit opt-out and gives merge priority over the legacy setting', async () => {
    expect(await render({ merge: false })).toContain('p-2 p-4 style-filled style-filled-alert')
    expect(await render({ twMerge: false, merge: true })).toBe('p-4 style-filled-alert sample-a sample-b')
  })
})

it('prefixes Air once without rewriting size props, matchers or consumer classes', async () => {
  vi.resetModules()
  vi.doMock('#build/app.config', () => ({ default: { b24ui: { prefix: 'tw', tv: { mergeConfig: { prefix: 'tw' } } } } }))
  try {
    const { tv } = await import('../../src/runtime/utils/tv')
    const theme = {
      slots: { base: 'tw:flex\npx-2', avatarSize: ['sm', 'xs'], kbdsAccent: 'default' },
      defaultVariants: { size: 'md' as const },
      variants: { size: { md: { base: 'text-sm' } } },
      compoundVariants: [{ size: 'md' as const, className: { base: 'font-bold' } }]
    }
    expect(tv(theme)().base()).toBe('tw:flex tw:px-2 tw:text-sm tw:font-bold')
    const ui = tv(theme, { slots: { base: 'custom tw:px-4' } })()
    expect(ui.base({ class: 'mine' })).toBe('tw:flex tw:text-sm tw:font-bold custom tw:px-4 mine')
    expect(ui.kbdsAccent()).toBe('default')
    expect(ui.avatarSize()).toBe('xs')
    expect(theme.slots.base).toBe('tw:flex\npx-2')
    theme.slots.base = 'grid'
    expect(tv(theme, { slots: { base: 'other' } })().base()).toBe('tw:grid tw:text-sm tw:font-bold other')
    expect(tv(theme)().base()).toBe('tw:grid tw:text-sm tw:font-bold')
    expect(tv({ extend: theme, slots: { base: 'custom' } })().base()).toBe('tw:grid tw:text-sm tw:font-bold custom')
  } finally {
    vi.doUnmock('#build/app.config')
    vi.doUnmock('tailwind-merge')
    vi.resetModules()
  }
})
