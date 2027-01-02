import { defineTheme } from '../utils/theme'
/**
 * Listbox
 * A selectable list component with search, virtualization, and rich item rendering capabilities.
 * ---
 */

export default defineTheme({
  slots: {
    root: [
      'flex flex-col min-h-0 min-w-0',
      'ring ring-inset ring-(--ui-color-design-outline-stroke)',
      'rounded-lg overflow-hidden',
      `outline-(--b24ui-border-color) has-focus-visible:outline-[length:var(--b24ui-focus-width,3px)] has-focus-visible:ring-(--b24ui-border-color)`
    ].join(' '),
    filter: '',
    input: 'mx-1 mt-1 min-w-0 shrink-0 self-stretch rounded-(--ui-border-radius-sm) bg-(--ui-color-design-tinted-na-bg) has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-(--ui-color-design-outline-focused-stroke)',
    content: 'relative overflow-y-auto flex-1 max-h-60 scroll-py-1 focus:outline-none',
    group: 'isolate',
    label: [
      'w-full min-w-[195px] h-(--popup-window-delimiter-section-height)',
      'px-4.5 mt-(--menu-item-block-stack-space)',
      'flex flex-row rtl:flex-row-reverse items-center',
      'select-none outline-none whitespace-nowrap',
      'text-start',
      'text-(length:--ui-size-sm)',
      'text-legend',
      'font-(--ui-font-weight-normal)',
      'after:ms-[10px] after:block after:flex-1 after:min-w-[15px] after:h-px after:bg-(--ui-color-divider-vibrant-default)'
    ].join(' '),
    separator: 'my-2 mx-4.5 h-[1px] bg-(--ui-color-divider-vibrant-default)',
    empty: [
      'py-2',
      'select-none outline-none whitespace-nowrap',
      'text-center',
      'text-(length:--popup-window-delimiter-font-size)/(--ui-font-line-height-lg)',
      'text-legend',
      'font-(--ui-font-weight-normal)'
    ].join(' '),
    loading: 'flex items-center justify-center text-muted',
    loadingIcon: 'shrink-0',
    item: [
      'group relative',
      'w-full flex items-start',
      'select-none outline-none',
      'before:absolute before:z-[-1] before:inset-0',
      'data-disabled:cursor-not-allowed data-disabled:opacity-[var(--b24ui-disabled-opacity,75%)]',
      'text-label',
      'data-highlighted:not-data-disabled:text-label',
      'data-[state=checked]:text-label',
      'data-highlighted:not-data-disabled:before:bg-(--ui-color-base-black-fixed)/3 dark:data-highlighted:not-data-disabled:before:bg-(--ui-color-base-black-fixed)',
      'transition-colors before:transition-colors'
    ].join(' '),
    itemLeadingIcon: 'size-[25px] shrink-0 text-(--ui-color-base-5)',
    itemLeadingAvatar: 'shrink-0',
    itemLeadingAvatarSize: '',
    itemLeadingChip: 'shrink-0',
    itemLeadingChipSize: '',
    itemWrapper: 'flex-1 flex flex-col min-w-0',
    itemLabel: 'truncate',
    itemDescription: 'truncate -mt-[6px] text-description text-(length:--ui-font-size-sm)',
    itemTrailing: 'ml-auto rtl:ml-0 rtl:mr-auto inline-flex items-center',
    itemTrailingIcon: 'shrink-0 text-(--ui-color-accent-main-primary)'
  },
  variants: {
    size: {
      xss: {
        itemTrailing: 'gap-[var(--ui-control-gap-xss,--spacing(1.5))]',
        label: 'py-1 px-[var(--ui-control-px-xss,var(--ui-control-px,0.25rem))] text-[length:calc(var(--ui-control-text-xss,calc(10px+0.125rem))-0.125rem)]/3 gap-1',
        empty: 'py-3 text-[10px]',
        loading: 'py-3',
        loadingIcon: 'size-2',
        item: 'py-1 px-[var(--ui-control-px-xss,var(--ui-control-px,0.25rem))] text-[10px] gap-1',
        itemLeadingIcon: 'size-3 mt-0.5',
        itemLeadingAvatar: 'size-3 mt-0.5',
        itemLeadingAvatarSize: '3xs', // @memo this wrong
        itemLeadingChip: 'size-3 mt-0.5',
        itemLeadingChipSize: 'sm',
        itemTrailingIcon: 'size-[var(--ui-control-icon-size-xss,--spacing(3))] mt-0.5'
      },
      xs: {
        itemTrailing: 'gap-[var(--ui-control-gap-xs,--spacing(1.5))]',
        label: 'py-1 px-[var(--ui-control-px-xs,var(--ui-control-px,0.25rem))] text-[length:calc(var(--ui-control-text-xs,calc(10px+0.125rem))-0.125rem)]/3 gap-1',
        empty: 'py-3 text-[12px]',
        loading: 'py-3',
        loadingIcon: 'size-[12px]',
        item: 'py-1 px-[var(--ui-control-px-xs,var(--ui-control-px,0.25rem))] text-[12px] gap-1',
        itemLeadingIcon: 'size-4 mt-0.5',
        itemLeadingAvatar: 'size-4 mt-0.5',
        itemLeadingAvatarSize: '3xs', // @memo this wrong
        itemLeadingChip: 'size-3 mt-0.5',
        itemLeadingChipSize: 'sm',
        itemTrailingIcon: 'size-[var(--ui-control-icon-size-xs,--spacing(4))] mt-0.5'
      },
      sm: {
        itemTrailing: 'gap-[var(--ui-control-gap-sm,--spacing(1.5))]',
        label: 'py-1.5 px-[var(--ui-control-px-sm,var(--ui-control-px,0.375rem))] text-[length:calc(var(--ui-control-text-sm,calc(10px+0.125rem))-0.125rem)]/3 gap-1.5',
        empty: 'py-4 text-[14px]',
        loading: 'py-4',
        loadingIcon: 'size-4',
        item: 'py-1.5 px-[var(--ui-control-px-sm,var(--ui-control-px,0.375rem))] text-[14px] gap-1.5',
        itemLeadingIcon: 'size-5',
        itemLeadingAvatar: 'size-5',
        itemLeadingAvatarSize: '3xs', // @memo this wrong
        itemLeadingChip: 'size-4 mt-1',
        itemLeadingChipSize: 'sm',
        itemTrailingIcon: 'size-[var(--ui-control-icon-size-sm,--spacing(5))]'
      },
      md: {
        itemTrailing: 'gap-[var(--ui-control-gap-md,--spacing(1.5))]',
        label: 'px-[var(--ui-control-px-md,var(--ui-control-px,1.125rem))] py-1.5 text-[length:calc(var(--ui-control-text-md,calc(--theme(--text-xs)+0.125rem))-0.125rem)]/[var(--tw-leading,--theme(--text-xs--line-height))] gap-1.5',
        empty: 'py-6 text-(length:--ui-font-size-xl)',
        loading: 'py-6',
        loadingIcon: 'size-6',
        item: 'px-[var(--ui-control-px-md,var(--ui-control-px,1.125rem))] py-1.5 text-(length:--ui-font-size-xl) gap-1.5',
        itemLeadingIcon: 'size-6',
        itemLeadingAvatar: 'size-6',
        itemLeadingAvatarSize: '2xs', // @memo this wrong
        itemLeadingChip: 'size-5 mt-1',
        itemLeadingChipSize: 'md',
        itemTrailingIcon: 'size-[var(--ui-control-icon-size-md,--spacing(6))]'
      },
      lg: {
        itemTrailing: 'gap-[var(--ui-control-gap-lg,--spacing(1.5))]',
        label: 'py-2 px-[var(--ui-control-px-lg,var(--ui-control-px,0.5rem))] text-[length:calc(var(--ui-control-text-lg,calc(--theme(--text-xs)+0.125rem))-0.125rem)]/[var(--tw-leading,--theme(--text-xs--line-height))] gap-2',
        empty: 'py-7 text-(length:--ui-font-size-xl)',
        loading: 'py-7',
        loadingIcon: 'size-8',
        item: 'py-2 px-[var(--ui-control-px-lg,var(--ui-control-px,0.5rem))] text-(length:--ui-font-size-xl) gap-2',
        itemLeadingIcon: 'size-7',
        itemLeadingAvatar: 'size-7',
        itemLeadingAvatarSize: '2xs', // @memo this wrong
        itemLeadingChip: 'size-5 mt-1',
        itemLeadingChipSize: 'md',
        itemTrailingIcon: 'size-[var(--ui-control-icon-size-lg,--spacing(6))]'
      },
      xl: {
        itemTrailing: 'gap-[var(--ui-control-gap-xl,--spacing(1.5))]',
        label: 'py-2 px-[var(--ui-control-px-xl,var(--ui-control-px,0.5rem))] text-[length:calc(var(--ui-control-text-xl,calc(var(--ui-font-size-xl)+0.125rem))-0.125rem)] gap-2',
        empty: 'py-8 text-(length:--ui-font-size-4xl)',
        loading: 'py-8',
        loadingIcon: 'size-10',
        item: 'py-2 px-[var(--ui-control-px-xl,var(--ui-control-px,0.5rem))] text-(length:--ui-font-size-4xl) gap-2',
        itemLeadingIcon: 'size-7',
        itemLeadingAvatar: 'size-7',
        itemLeadingAvatarSize: 'xs', // @memo this wrong
        itemLeadingChip: 'size-6',
        itemLeadingChipSize: 'lg',
        itemTrailingIcon: 'size-[var(--ui-control-icon-size-xl,--spacing(6))]',
        itemDescription: 'text-(length:--ui-font-size-xl)'
      }
    },
    color: {
      'air-primary': { root: 'style-filled' },
      'air-primary-success': { root: 'style-filled-success' },
      'air-primary-alert': { root: 'style-filled-alert' },
      'air-primary-copilot': { root: 'style-filled-copilot' },
      'air-primary-warning': { root: 'style-filled-warning' }
    },
    virtualize: {
      true: {
        content: 'p-1 isolate'
      },
      false: {
        content: 'divide-y divide-(--ui-color-divider-default)'
      }
    },
    disabled: {
      true: {
        root: 'cursor-not-allowed opacity-[var(--b24ui-disabled-opacity,30%)]'
      }
    },
    highlight: { true: { base: 'ring ring-inset ring-(--b24ui-border-color)' } }
  },
  defaultVariants: {
    color: 'air-primary',
    size: 'md'
  }
})
