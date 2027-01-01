import { describe, it, expect } from 'vitest'
import { tv } from '../../src/runtime/utils/tv'
import theme from '../../src/runtime/theme/calendar'

/**
 * Month and year cells (nuxt/ui#6582) are drawn by the same `cellTrigger` slot
 * as days. Upstream colours them from `options.theme.colors` loops; this fork
 * has no `theme.colors` and colours the trigger once, with air tokens through
 * the `--b24ui-*` variables the `color` variant sets on the root. So the month
 * and year views get selected, today, hover, highlighted and focus states only
 * as long as the `view` variant leaves them alone and adds shape and grid only.
 *
 * Snapshots catch a changed class string, not a lost state: a `view` entry that
 * re-declares `bg-…` or drops `data-selected:` re-renders every picker snapshot
 * and reads as an intended restyle.
 */

const calendar = tv(theme as any)

function trigger(view: 'day' | 'month' | 'year'): string {
  return (calendar({ view } as any) as any).cellTrigger()
}

const STATES = [
  'data-selected:bg-(--b24ui-background)',
  'data-selected:text-(--b24ui-color)',
  'data-today:not-data-selected:text-(--b24ui-background)',
  'data-highlighted:bg-(--b24ui-background)',
  'hover:not-data-[disabled]:not-data-[selected]:bg-(--b24ui-background)',
  'focus-visible:ring-(--b24ui-background-hover)',
  'data-unavailable:line-through',
  'data-disabled:opacity-[var(--b24ui-disabled-opacity,30%)]'
]

describe('Calendar month and year cells', () => {
  it.each(['month', 'year'] as const)('%s cells keep every state of the day cell', (view) => {
    const day = trigger('day')
    const picker = trigger(view)
    for (const state of STATES) {
      expect(day, `day: ${state}`).toContain(state)
      expect(picker, `${view}: ${state}`).toContain(state)
    }
  })

  it.each(['month', 'year'] as const)('%s cells are rounded rectangles in a four-column grid', (view) => {
    const result = calendar({ view } as any) as any
    expect(result.cellTrigger()).toContain('rounded-md')
    expect(result.cellTrigger()).not.toContain('rounded-full')
    expect(result.gridRow()).toContain('grid-cols-4')
  })

  it('the view variant adds no colour of its own', () => {
    for (const [view, slots] of Object.entries(theme.variants.view)) {
      for (const classes of Object.values(slots as Record<string, string>)) {
        // Only the day view dims days outside the month — with a token, not a palette colour.
        const colours = classes.split(' ').filter(c => /^(?:[\w-]+:)*(?:bg|text|ring)-/.test(c) && !/text-\(--ui-color-design-plain-na-content-secondary\)$/.test(c))
        expect(colours, view).toEqual([])
      }
    }
  })

  it('is built on air tokens, not nuxt/ui semantic colours', () => {
    // A function default export means the upstream `(options) => …theme.colors` shape came back.
    expect(typeof theme).toBe('object')
    const all = JSON.stringify(theme)
    for (const token of ['text-inverted', 'ring-accented', 'bg-elevated', 'text-muted', 'text-dimmed', 'bg-primary', 'text-primary']) {
      expect(all).not.toContain(token)
    }
  })
})
