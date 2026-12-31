import { defineTheme } from '../utils/theme'

export default defineTheme({
  slots: {
    root: 'min-w-0 flex-1',
    compact: 'relative w-fit',
    badge: 'pointer-events-none absolute -end-1 top-0 h-4 min-w-4 justify-center rounded-full px-1 text-[11px] font-semibold',
    full: 'flex min-h-[34px] min-w-0 flex-nowrap items-center gap-1 rounded-(--ui-border-radius-md) px-1 ring ring-inset ring-(--ui-color-design-outline-stroke) focus-within:ring-2 focus-within:ring-(--ui-color-design-outline-focused-stroke)',
    token: 'my-0.5 max-w-full min-w-0 shrink!',
    tokenLabel: 'truncate',
    overflow: 'flex shrink-0 items-center gap-0',
    more: 'rounded-e-none pe-1',
    removeGroup: 'rounded-s-none px-1',
    entry: 'min-w-0 flex-1',
    input: 'w-full min-w-0',
    searchButton: 'ms-auto shrink-0 enabled:cursor-pointer',
    clearButton: '-ms-1 size-6! shrink-0'
  },
  variants: {
    labelled: {
      true: { searchButton: 'flex-1 justify-start' },
      false: { searchButton: 'size-6!' }
    },
    counted: { true: { compact: 'pt-1' } }
  }
})
