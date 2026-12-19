import { describe, expect, it } from 'vitest'
import { initialLayout, parseLayout, revise, samples, serializeLayout } from '../../docs/utils/liveForm'

describe('Play live company layout', () => {
  it('round trips every sample without mutating history', () => {
    let layout = initialLayout()
    for (const sample of samples) {
      const before = serializeLayout(layout)
      const next = revise(layout, sample.ops)
      expect(parseLayout(serializeLayout(next))).toEqual(next)
      expect(serializeLayout(layout)).toBe(before)
      layout = next
    }
    expect(layout.fields.map(f => f.id)).toEqual(['name', 'email', 'phone', 'comment'])
    expect(layout.fields[0]?.required).toBe(true)
    expect(layout.fields[3]?.extra).toBe(true)
    expect(layout).toMatchObject({ list: true, promo: true, filter: true, wide: true })
  })
  it('keeps field settings on move and dependent flags consistent', () => {
    const before = revise(initialLayout(), ['add tax', 'require tax', 'extra tax', 'on filter'])
    const moved = revise(before, ['before tax phone', 'off list'])
    expect(moved.fields[1]).toMatchObject({ id: 'tax', required: true, extra: false })
    expect(moved.filter).toBe(false)
    expect(revise(moved, ['optional tax', 'main tax']).fields[1]?.required).toBe(false)
  })
  it.each(['', '0000-phone00', '0000-name00-name01', '0100-name00', '0000-name00-__proto__00', '0000-name00-<script>00', '1'.repeat(151)])('rejects invalid links %s', (value) => {
    expect(() => parseLayout(value)).toThrow()
  })
  it('rejects unsupported plans atomically', () => {
    const before = initialLayout()
    for (const ops of [[], null, ['add tax', 'remove phone'], ['before email site'], ['after phone phone'], ['require email'], ['on __proto__'], ['add constructor'], ['add tax x'], ['add name'], ['on filter extra'], Array.from({ length: 13 }).fill('off wide'), [{ code: 'bad' }]]) {
      expect(() => revise(before, ops)).toThrow()
      expect(before).toEqual(initialLayout())
    }
  })
})
