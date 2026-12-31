import { afterEach, describe, expect, it, vi } from 'vitest'

describe('theme merger settings', () => {
  afterEach(() => {
    vi.doUnmock('#build/app.config')
    vi.resetModules()
  })

  async function render(settings: Record<string, unknown>, base = 'p-2 p-4 style-filled style-filled-alert sample-a sample-b') {
    vi.resetModules()
    vi.doMock('#build/app.config', () => ({ default: { b24ui: { tv: settings } } }))
    const { tv } = await import('../../src/runtime/utils/tv')
    return tv({ slots: { base } })().base()
  }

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

  it('respects explicit opt-out and gives merge priority over the legacy setting', async () => {
    expect(await render({ merge: false })).toContain('p-2 p-4 style-filled style-filled-alert')
    expect(await render({ twMerge: false, merge: true })).toBe('p-4 style-filled-alert sample-a sample-b')
  })
})
