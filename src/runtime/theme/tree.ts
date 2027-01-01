import { defineTheme } from '../utils/theme'
/**
 * Tree
 * A hierarchical list of nested items: departments, folders, catalog sections.
 * ---
 * Ported from nuxt/ui v4 `src/runtime/theme/tree.ts`: same slots, the same `size`,
 * `selected`, `disabled` and `virtualize` variants and the same paddings (the
 * component's flattened-indent formula counts in them). Colors are air
 * tokens instead of `theme.colors`:
 *
 * - `color` sets the `style-filled*` surface on the root (as `InputRating` and
 *   `Listbox` do); a selected item takes its accent, `--b24ui-background`.
 * - the focus ring is the design system's focus token
 *   (`--ui-color-design-outline-focused-stroke`), not the item color.
 * - selected and hover backgrounds are the selection and hover tokens.
 * - text sizes are the `--ui-font-size-*` scale: 12px for `xs`/`sm`, 14px for
 *   `md`/`lg`, 16px for `xl` — upstream's `text-xs` / `text-sm` / `text-base`.
 */
export default defineTheme({
  slots: {
    root: 'relative isolate',
    item: 'w-full',
    listWithChildren: 'border-s border-(--ui-color-divider-default)',
    itemWithChildren: 'ps-1.5 -ms-px',
    link: [
      'relative group w-full flex items-center select-none',
      'text-label',
      'before:absolute before:inset-y-px before:inset-x-0 before:z-[-1] before:rounded-(--ui-border-radius-sm)',
      'focus:outline-none focus-visible:outline-none',
      'focus-visible:before:outline-[length:var(--b24ui-focus-width,3px)] focus-visible:before:outline-(--ui-color-design-outline-focused-stroke)'
    ].join(' '),
    linkLeadingIcon: 'shrink-0 relative text-(--ui-color-design-plain-content-icon-secondary)',
    linkLabel: 'truncate',
    linkTrailing: 'ms-auto inline-flex gap-1.5 items-center',
    linkTrailingIcon: 'shrink-0 transform transition-transform duration-200 ease-out motion-reduce:transition-none group-data-expanded:rotate-180 text-(--ui-color-design-plain-content-icon-secondary)'
  },
  variants: {
    virtualize: {
      true: {
        root: 'overflow-y-auto'
      }
    },
    color: {
      'air-primary': { root: 'style-filled' },
      'air-primary-success': { root: 'style-filled-success' },
      'air-primary-alert': { root: 'style-filled-alert' },
      'air-primary-copilot': { root: 'style-filled-copilot' },
      'air-primary-warning': { root: 'style-filled-warning' }
    },
    size: {
      xs: {
        listWithChildren: 'ms-4',
        link: 'px-2 py-1 text-(length:--ui-font-size-xs) gap-1',
        linkLeadingIcon: 'size-4',
        linkTrailingIcon: 'size-4'
      },
      sm: {
        listWithChildren: 'ms-4.5',
        link: 'px-2.5 py-1.5 text-(length:--ui-font-size-xs) gap-1.5',
        linkLeadingIcon: 'size-4',
        linkTrailingIcon: 'size-4'
      },
      md: {
        listWithChildren: 'ms-5',
        link: 'px-2.5 py-1.5 text-(length:--ui-font-size-md) gap-1.5',
        linkLeadingIcon: 'size-5',
        linkTrailingIcon: 'size-5'
      },
      lg: {
        listWithChildren: 'ms-5.5',
        link: 'px-3 py-2 text-(length:--ui-font-size-md) gap-2',
        linkLeadingIcon: 'size-5',
        linkTrailingIcon: 'size-5'
      },
      xl: {
        listWithChildren: 'ms-6',
        link: 'px-3 py-2 text-(length:--ui-font-size-xl) gap-2',
        linkLeadingIcon: 'size-6',
        linkTrailingIcon: 'size-6'
      }
    },
    selected: {
      true: {
        link: 'text-(--b24ui-background) before:bg-(--ui-color-design-selection-bg)',
        linkLeadingIcon: 'text-(--b24ui-background)'
      }
    },
    disabled: {
      true: {
        link: 'cursor-not-allowed opacity-[var(--b24ui-disabled-opacity,75%)]'
      }
    }
  },
  compoundVariants: [{
    selected: false,
    disabled: false,
    class: {
      link: 'hover:before:bg-(--ui-color-base-black-fixed)/3 dark:hover:before:bg-(--ui-color-base-black-fixed) transition-colors before:transition-colors'
    }
  }],
  defaultVariants: {
    color: 'air-primary',
    size: 'md'
  }
})
