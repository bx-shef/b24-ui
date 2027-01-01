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
    root: 'relative isolate [--b24ui-tree-spacing:--spacing(1)]',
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
        listWithChildren: 'ms-[calc(var(--ui-control-px-xs,--spacing(2))+var(--ui-control-icon-size-xs,--spacing(4))/2)]',
        link: '[--ui-control-px:var(--ui-control-px-xs,--spacing(2))] px-(--ui-control-px) py-[var(--ui-control-py-xs,--spacing(1))] text-(length:--ui-font-size-xs) gap-[var(--ui-control-gap-xs,--spacing(1))]',
        linkLeadingIcon: 'size-[var(--ui-control-icon-size-xs,--spacing(4))]',
        linkTrailingIcon: 'size-[var(--ui-control-icon-size-xs,--spacing(4))]'
      },
      sm: {
        listWithChildren: 'ms-[calc(var(--ui-control-px-sm,--spacing(2.5))+var(--ui-control-icon-size-sm,--spacing(4))/2)]',
        link: '[--ui-control-px:var(--ui-control-px-sm,--spacing(2.5))] px-(--ui-control-px) py-[var(--ui-control-py-sm,--spacing(1.5))] text-(length:--ui-font-size-xs) gap-[var(--ui-control-gap-sm,--spacing(1.5))]',
        linkLeadingIcon: 'size-[var(--ui-control-icon-size-sm,--spacing(4))]',
        linkTrailingIcon: 'size-[var(--ui-control-icon-size-sm,--spacing(4))]'
      },
      md: {
        listWithChildren: 'ms-[calc(var(--ui-control-px-md,--spacing(2.5))+var(--ui-control-icon-size-md,--spacing(5))/2)]',
        link: '[--ui-control-px:var(--ui-control-px-md,--spacing(2.5))] px-(--ui-control-px) py-[var(--ui-control-py-md,--spacing(1.5))] text-(length:--ui-font-size-md) gap-[var(--ui-control-gap-md,--spacing(1.5))]',
        linkLeadingIcon: 'size-[var(--ui-control-icon-size-md,--spacing(5))]',
        linkTrailingIcon: 'size-[var(--ui-control-icon-size-md,--spacing(5))]'
      },
      lg: {
        listWithChildren: 'ms-[calc(var(--ui-control-px-lg,--spacing(3))+var(--ui-control-icon-size-lg,--spacing(5))/2)]',
        link: '[--ui-control-px:var(--ui-control-px-lg,--spacing(3))] px-(--ui-control-px) py-[var(--ui-control-py-lg,--spacing(2))] text-(length:--ui-font-size-md) gap-[var(--ui-control-gap-lg,--spacing(2))]',
        linkLeadingIcon: 'size-[var(--ui-control-icon-size-lg,--spacing(5))]',
        linkTrailingIcon: 'size-[var(--ui-control-icon-size-lg,--spacing(5))]'
      },
      xl: {
        listWithChildren: 'ms-[calc(var(--ui-control-px-xl,--spacing(3))+var(--ui-control-icon-size-xl,--spacing(6))/2)]',
        link: '[--ui-control-px:var(--ui-control-px-xl,--spacing(3))] px-(--ui-control-px) py-[var(--ui-control-py-xl,--spacing(2))] text-(length:--ui-font-size-xl) gap-[var(--ui-control-gap-xl,--spacing(2))]',
        linkLeadingIcon: 'size-[var(--ui-control-icon-size-xl,--spacing(6))]',
        linkTrailingIcon: 'size-[var(--ui-control-icon-size-xl,--spacing(6))]'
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
