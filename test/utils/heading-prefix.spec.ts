import { describe, expect, it } from 'vitest'
import { applyPrefixToObject } from '../../src/runtime/utils/prefix'

describe('heading typography', () => {
  it('keeps the base.css marker while prefixing nearby utilities exactly once', () => {
    const theme = { slots: { title: 'b24ui-heading font-bold tw:text-lg' } }
    const prefixed = applyPrefixToObject(theme, 'tw')

    expect(prefixed.slots.title).toBe('b24ui-heading tw:font-bold tw:text-lg')
    expect(applyPrefixToObject(prefixed, 'tw')).toEqual(prefixed)
  })
})
