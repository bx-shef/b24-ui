import { describe, expect, it } from 'vitest'
import en from '../../src/runtime/locale/en'
import { turnLabel } from '../../src/runtime/utils/turnLabel'

describe('turnLabel', () => {
  it('falls back for old locales and malformed progress data', () => {
    const locale = { ...en, messages: { ...en.messages, chatTurn: undefined } }
    expect(turnLabel(locale, 'tools', 2)).toBe('Tools: 2')
    for (const key of ['toString', { toString: null }]) {
      expect(turnLabel(locale, key as never)).toBe('Error')
    }
  })
})
