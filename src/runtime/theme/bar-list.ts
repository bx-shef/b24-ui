import { defineTheme } from '../utils/theme'
/**
 * BarList
 * A list of horizontal bars to compare values.
 * ---
 * The bar paints `--b24ui-bar-list-color` (a color) and `--b24ui-bar-list-image` (a gradient),
 * falling back to the `color` variant. Set them on the list, on `:root` / `.dark`, or per item
 * with `item.color` (bx-shef/b24-ui#256). A `bg-*` class in `b24ui.bar` still replaces them.
 */
export default defineTheme({
  slots: {
    root: 'flex min-w-0 flex-col',
    item: 'grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-1',
    label: 'truncate text-(--ui-color-design-plain-content)',
    value: 'text-end font-(--ui-font-weight-medium) tabular-nums text-(--ui-color-design-plain-content)',
    track: [
      'col-span-2 block w-full overflow-hidden',
      'rounded-(--ui-border-radius-pill)',
      'bg-(--ui-color-base-5)'
    ].join(' '),
    bar: [
      'block h-full rounded-(--ui-border-radius-pill)',
      'bg-[color:var(--b24ui-bar-list-color,var(--b24ui-background))]',
      'bg-[image:var(--b24ui-bar-list-image,none)]',
      'transition-[width] duration-200 ease-out motion-reduce:transition-none'
    ].join(' ')
  },
  variants: {
    color: {
      'air-primary': { root: 'style-filled' },
      'air-primary-success': { root: 'style-filled-success' },
      'air-primary-alert': { root: 'style-filled-alert' },
      'air-primary-copilot': { root: 'style-filled-copilot' },
      'air-primary-warning': { root: 'style-filled-warning' }
    },
    size: {
      sm: {
        root: 'gap-2',
        label: 'text-(length:--ui-font-size-xs)',
        value: 'text-(length:--ui-font-size-xs)',
        track: 'h-[4px]'
      },
      md: {
        root: 'gap-3',
        label: 'text-(length:--ui-font-size-sm)',
        value: 'text-(length:--ui-font-size-sm)',
        track: 'h-[6px]'
      },
      lg: {
        root: 'gap-4',
        label: 'text-(length:--ui-font-size-md)',
        value: 'text-(length:--ui-font-size-md)',
        track: 'h-[8px]'
      }
    }
  },
  defaultVariants: {
    color: 'air-primary',
    size: 'md'
  }
})
