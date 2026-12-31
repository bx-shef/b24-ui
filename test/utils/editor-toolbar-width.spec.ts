import { describe, it, expect } from 'vitest'
import { tv } from '../../src/runtime/utils/tv'
import theme from '../../src/runtime/theme/editor-toolbar'

/**
 * bx-shef/b24-ui#297: the bubble toolbar of the Editor template was 426px on a 390px phone
 * and stretched the page. A menu over the text must wrap within the screen.
 */
describe('EditorToolbar menu width (#297)', () => {
  for (const layout of ['bubble', 'floating'] as const) {
    it(`${layout} wraps and stays narrower than the screen`, () => {
      const base = (tv(theme as any) as any)({ layout }).base()
      expect(base).toContain('flex-wrap')
      expect(base).toContain('max-w-[calc(100vw-1rem)]')
      expect((tv(theme as any) as any)({ layout }).group()).toContain('flex-wrap')
    })
  }

  it('fixed toolbar keeps its layout', () => {
    expect((tv(theme as any) as any)({ layout: 'fixed' }).base()).not.toContain('max-w-')
  })
})
