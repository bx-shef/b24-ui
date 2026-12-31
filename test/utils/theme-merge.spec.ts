import { afterEach, describe, expect, it, vi } from 'vitest'

describe('theme merger settings', () => {
  afterEach(() => {
    vi.doUnmock('#build/app.config')
    vi.resetModules()
  })

  async function render(settings: Record<string, unknown>) {
    vi.resetModules()
    vi.doMock('#build/app.config', () => ({ default: { b24ui: { tv: settings } } }))
    const { tv } = await import('../../src/runtime/utils/tv')
    return tv({ slots: { base: 'p-2 p-4 style-filled style-filled-alert sample-a sample-b' } })().base()
  }

  it.each(['mergeConfig', 'twMergeConfig'])('extends Air through %s', async (key) => {
    const classGroups = { sample: ['sample-a', 'sample-b'] }
    expect(await render({ [key]: { classGroups } })).toBe('p-4 style-filled-alert sample-b')
  })

  it('respects explicit opt-out and gives merge priority over the legacy setting', async () => {
    expect(await render({ merge: false })).toContain('p-2 p-4 style-filled style-filled-alert')
    expect(await render({ twMerge: false, merge: true })).toBe('p-4 style-filled-alert sample-a sample-b')
  })
})
