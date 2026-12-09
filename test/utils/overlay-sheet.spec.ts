import { describe, it, expect } from 'vitest'
import { tv } from '../../src/runtime/utils/tv'
import modal from '../../src/theme/modal'
import slideover from '../../src/theme/slideover'

/**
 * bx-shef/b24-ui#298 (owner's rule, 2026-12-09): below 768 CSS px Modal is a bottom
 * sheet and Slideover a tall bottom sheet, by default; `sheet: false` opts out;
 * fullscreen Modal is not a sheet. #316: without `#footer` the Modal body carries the
 * bottom padding, so buttons in the body do not sit on the window edge.
 */
const m = (v: Record<string, unknown> = {}) => tv(modal as any)({ transition: true, ...v } as any)
const s = (v: Record<string, unknown> = {}) => tv(slideover as any)({ transition: true, ...v } as any)

describe('overlay sheet below 768px (#298)', () => {
  it('Modal is a bottom sheet by default', () => {
    const content = m().content()
    for (const cls of ['max-md:bottom-0!', 'max-md:top-auto!', 'max-md:w-full!', 'max-md:max-w-full!', 'max-md:rounded-b-none!']) {
      expect(content).toContain(cls)
    }
    // `max-w-none` resolves to a width of 0 in this library (#311): never use it here
    expect(content).not.toContain('max-w-none')
    expect(content).toContain('slide-in-from-bottom')
  })

  it('Modal opts out with sheet: false and is never a sheet when fullscreen', () => {
    expect(m({ sheet: false }).content()).not.toContain('max-md:')
    expect(m({ fullscreen: true }).content()).not.toContain('max-md:bottom-0!')
  })

  it('scrollable Modal docks its overlay to the bottom', () => {
    expect(m({ scrollable: true }).overlay()).toContain('max-md:place-items-end!')
  })

  it('Modal body without #footer gets the bottom padding and the safe area (#316)', () => {
    expect(m().body()).toContain('pb-4')
    expect(m().body()).toContain('env(safe-area-inset-bottom)')
    expect(m({ useFooter: true }).body()).not.toContain('pb-4')
    expect(m({ useFooter: true }).footer()).toContain('env(safe-area-inset-bottom)')
  })

  for (const side of ['top', 'right', 'bottom', 'left'] as const) {
    it(`Slideover side=${side} is a tall bottom sheet by default`, () => {
      const content = s({ side }).content()
      for (const cls of ['max-md:bottom-0!', 'max-md:top-auto!', 'max-md:w-full!', 'max-md:h-[calc(100dvh-2rem)]!']) {
        expect(content).toContain(cls)
      }
      expect(content).not.toContain('max-h-none')
      expect(s({ side, sheet: false }).content()).not.toContain('max-md:')
    })
  }

  it('Slideover close button hanging outside the panel moves inside the sheet', () => {
    expect(s({ side: 'right', inset: false }).close()).toContain('max-md:translate-x-0!')
    expect(s({ side: 'right', inset: false }).header()).toContain('max-md:pe-14')
  })
})
