import { defineTheme } from '../../utils/theme'
/**
 * ContentNavigation
 * An accordion-style navigation component for organizing page links.
 * ---
 * Ported from nuxt/ui v4 `src/runtime/theme/content/content-navigation.ts`: same
 * slots and the same `color`, `highlightColor`, `variant`, `active`,
 * `disabled`, `highlight` and `level` variants, the same paddings and the same
 * highlight bar. Colors are air tokens instead of `theme.colors`:
 *
 * - `color` sets the `style-filled*` surface on the root (as `Breadcrumb` and
 *   `Tree` do); an active link takes its accent, `--b24ui-background`.
 *   `air-primary-no-accent` stands for upstream's `neutral`: the active link
 *   takes the legend text color.
 * - `highlightColor` paints the line next to the active link with the same
 *   accent read from its own token, so it can differ from `color`.
 * - the focus ring is the design system's focus token
 *   (`--ui-color-design-outline-focused-stroke`), not the link color.
 * - the active pill and hover backgrounds are the selection and hover tokens.
 * - text is `--ui-font-size-md` (14px), upstream's `text-sm`.
 */
export default defineTheme({
  slots: {
    root: '',
    content: [
      'motion-safe:data-[state=open]:animate-[accordion-down_200ms_var(--ease-out)]',
      'motion-safe:data-[state=closed]:animate-[accordion-up_200ms_var(--ease-out)]',
      'data-[state=closed]:overflow-hidden',
      'focus:outline-none'
    ].join(' '),
    list: 'isolate -mx-2.5 -mt-1.5',
    item: '',
    listWithChildren: 'ms-5 border-s border-(--ui-color-divider-default)',
    itemWithChildren: 'flex flex-col data-[state=open]:mb-1.5',
    trigger: 'font-(--ui-font-weight-semi-bold)',
    link: [
      'group relative w-full px-2.5 py-1.5 flex items-center gap-1.5',
      'text-(length:--ui-font-size-md)',
      'before:absolute before:inset-y-px before:inset-x-0 before:z-[-1] before:rounded-(--ui-border-radius-sm)',
      'focus:outline-none focus-visible:outline-none',
      'focus-visible:before:outline-[length:var(--b24ui-focus-width,3px)] focus-visible:before:outline-(--ui-color-design-outline-focused-stroke)'
    ].join(' '),
    linkLeadingIcon: 'shrink-0 size-5',
    linkTrailing: 'ms-auto inline-flex gap-1.5 items-center',
    linkTrailingBadge: 'shrink-0',
    linkTrailingBadgeSize: 'sm',
    linkTrailingIcon: 'size-5 transform transition-transform duration-200 ease-out motion-reduce:transition-none shrink-0 group-data-[state=open]:rotate-180 text-(--ui-color-design-plain-content-icon-secondary)',
    linkTitle: 'truncate',
    linkTitleExternalIcon: 'inline-block size-3 align-top text-(--ui-color-design-plain-content-icon-secondary)'
  },
  variants: {
    color: {
      'air-primary': { root: 'style-filled' },
      'air-primary-success': { root: 'style-filled-success' },
      'air-primary-alert': { root: 'style-filled-alert' },
      'air-primary-copilot': { root: 'style-filled-copilot' },
      'air-primary-warning': { root: 'style-filled-warning' },
      'air-primary-no-accent': { root: 'style-filled-no-accent' }
    },
    highlightColor: {
      'air-primary': { base: '' },
      'air-primary-success': { base: '' },
      'air-primary-alert': { base: '' },
      'air-primary-copilot': { base: '' },
      'air-primary-warning': { base: '' },
      'air-primary-no-accent': { base: '' }
    },
    variant: {
      pill: { base: '' },
      link: { base: '' }
    },
    active: {
      true: {
        link: 'font-(--ui-font-weight-medium)'
      },
      false: {
        link: 'text-description',
        linkLeadingIcon: 'text-(--ui-color-design-plain-content-icon-secondary)'
      }
    },
    disabled: {
      true: {
        trigger: 'data-[state=open]:text-legend'
      }
    },
    highlight: {
      true: {}
    },
    level: {
      true: {
        item: 'ps-1.5 -ms-px',
        itemWithChildren: 'ps-1.5 -ms-px'
      }
    }
  },
  compoundVariants: [{
    highlight: true,
    level: true,
    class: {
      link: 'after:absolute after:-start-1.5 after:inset-y-0.5 after:block after:w-px after:rounded-full after:transition-colors'
    }
  }, {
    disabled: false,
    active: false,
    variant: 'pill',
    class: {
      link: [
        'hover:text-legend data-[state=open]:text-legend',
        'hover:before:bg-(--ui-color-base-black-fixed)/3 dark:hover:before:bg-(--ui-color-base-black-fixed)',
        'transition-colors before:transition-colors'
      ].join(' '),
      linkLeadingIcon: 'group-hover:text-label group-data-[state=open]:text-label transition-colors'
    }
  }, {
    color: ['air-primary', 'air-primary-success', 'air-primary-alert', 'air-primary-copilot', 'air-primary-warning'],
    active: true,
    class: {
      link: 'text-(--b24ui-background)',
      linkLeadingIcon: 'text-(--b24ui-background) group-data-[state=open]:text-(--b24ui-background)'
    }
  }, {
    color: 'air-primary-no-accent',
    active: true,
    class: {
      link: 'text-legend',
      linkLeadingIcon: 'text-legend group-data-[state=open]:text-legend'
    }
  }, {
    variant: 'pill',
    active: true,
    highlight: false,
    class: {
      link: 'before:bg-(--ui-color-design-selection-bg)'
    }
  }, {
    variant: 'pill',
    active: true,
    highlight: true,
    disabled: false,
    class: {
      link: 'hover:before:bg-(--ui-color-base-black-fixed)/3 dark:hover:before:bg-(--ui-color-base-black-fixed) before:transition-colors'
    }
  }, {
    disabled: false,
    active: false,
    variant: 'link',
    class: {
      link: 'hover:text-legend data-[state=open]:text-legend transition-colors',
      linkLeadingIcon: 'group-hover:text-label group-data-[state=open]:text-label transition-colors'
    }
  }, {
    highlightColor: 'air-primary',
    highlight: true,
    level: true,
    active: true,
    class: { link: 'after:bg-(--ui-color-design-filled-bg)' }
  }, {
    highlightColor: 'air-primary-success',
    highlight: true,
    level: true,
    active: true,
    class: { link: 'after:bg-(--ui-color-design-filled-success-bg)' }
  }, {
    highlightColor: 'air-primary-alert',
    highlight: true,
    level: true,
    active: true,
    class: { link: 'after:bg-(--ui-color-design-filled-alert-bg)' }
  }, {
    highlightColor: 'air-primary-copilot',
    highlight: true,
    level: true,
    active: true,
    class: { link: 'after:bg-(--ui-color-design-filled-copilot-bg)' }
  }, {
    highlightColor: 'air-primary-warning',
    highlight: true,
    level: true,
    active: true,
    class: { link: 'after:bg-(--ui-color-design-filled-warning-bg)' }
  }, {
    highlightColor: 'air-primary-no-accent',
    highlight: true,
    level: true,
    active: true,
    class: { link: 'after:bg-(--b24ui-typography-legend-color)' }
  }],
  defaultVariants: {
    color: 'air-primary',
    highlightColor: 'air-primary',
    variant: 'pill'
  }
})
