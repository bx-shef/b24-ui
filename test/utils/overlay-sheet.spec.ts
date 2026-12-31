import { describe, it, expect } from 'vitest'
import { tv } from '../../src/runtime/utils/tv'
import modal from '../../src/runtime/theme/modal'
import slideover from '../../src/runtime/theme/slideover'

/**
 * bx-shef/b24-ui#298 (owner's rule, 2026-12-09): below 768 CSS px Modal is a bottom
 * sheet and Slideover a tall bottom sheet, by default; `sheet: false` opts out;
 * fullscreen Modal is not a sheet. #316: without `#footer` the Modal body carries the
 * bottom padding, so buttons in the body do not sit on the window edge.
 */
const m = (v: Record<string, unknown> = {}): any => (tv(modal as any) as any)({ transition: true, ...v })
const s = (v: Record<string, unknown> = {}): any => (tv(slideover as any) as any)({ transition: true, ...v })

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
    expect(m().body()).toContain('env(safe-area-inset-bottom,0px)')
    expect(m({ useFooter: true }).body()).not.toContain('pb-4')
    expect(m({ useFooter: true }).footer()).toContain('env(safe-area-inset-bottom,0px)')
  })

  for (const side of ['top', 'right', 'bottom', 'left'] as const) {
    it(`Slideover side=${side} is a tall bottom sheet by default`, () => {
      const content = s({ side }).content()
      for (const cls of ['max-md:bottom-[var(--sheet-bottom)]!', 'max-md:top-auto!', 'max-md:w-full!', 'max-md:h-[var(--sheet-height)]!']) {
        expect(content).toContain(cls)
      }
      expect(content).not.toContain('max-h-none')
      expect(s({ side, sheet: false }).content()).not.toContain('max-md:')
    })
  }

  it('moves the same action group from the side to the top of the sheet', () => {
    for (const [sheet, prefix] of [[true, 'max-md'], ['narrow', 'max-[481px]']] as const) {
      for (const side of ['left', 'bottom', 'right']) {
        const panel = s({ side, inset: false, sheet: sheet === true, narrowSheet: sheet === 'narrow' })
        expect(panel.externalActions()).toContain(side === 'left' ? 'left-full' : 'right-full')
        expect(panel.externalActions()).toContain(`${prefix}:bottom-full`)
        expect(panel.externalActions()).toContain(`${prefix}:flex-row`)
        expect(panel.content()).toContain(`${prefix}:w-full!`)
        expect(panel.content()).toContain('[--sheet-gap:40px]')
        expect(panel.content()).toContain('env(safe-area-inset-top,0px)')
        expect(panel.footer()).toContain('env(safe-area-inset-bottom,0px)')
        expect(panel.body()).toContain('env(safe-area-inset-bottom,0px)')
      }
    }
    expect(s({ inset: false, sheet: false }).externalActions()).not.toContain('bottom-full')
  })

  // review of #335
  it('fixed Modal sheet docks to the edge and limits its height; scrollable one does not limit it', () => {
    const fixed = m().content()
    for (const cls of ['max-md:translate-x-0!', 'max-md:translate-y-0!', 'max-md:left-0!', 'max-md:max-h-[90dvh]!']) {
      expect(fixed).toContain(cls)
    }
    // the overlay scrolls a scrollable modal: a height limit cuts the background off the body
    expect(m({ scrollable: true }).content()).not.toMatch(/max-md:max-h-/)
  })

  it('fullscreen Modal keeps its own body padding and gets no sheet classes', () => {
    const f = m({ fullscreen: true })
    expect(f.body()).toContain('py-4')
    expect(f.body()).not.toContain('pb-4')
    for (const slot of ['content', 'overlay', 'body', 'footer'] as const) {
      expect((f as any)[slot]()).not.toContain('max-md:')
    }
  })

  it('Slideover footer clears the home indicator, and the body clears the taller footer', () => {
    expect(s().footer()).toContain('env(safe-area-inset-bottom,0px)')
    expect(s({ useFooter: true }).footer()).toContain('shrink-0')
    expect(s({ useFooter: true }).footer()).not.toMatch(/(?:^|\s|:)absolute\b/)
    expect(s({ useFooter: true }).body()).not.toMatch(/(?:^|\s|:)mb-/)
    expect(s({ useFooter: false }).body()).toContain('sm:max-md:pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]')
  })

  it('inset and top Slideovers still become a full-width bottom sheet', () => {
    for (const v of [{ inset: true }, { side: 'top' }]) {
      const content = s(v).content()
      for (const cls of ['max-md:inset-x-0!', 'max-md:bottom-[var(--sheet-bottom)]!', 'max-md:rounded-b-none!']) {
        expect(content).toContain(cls)
      }
    }
  })
})
