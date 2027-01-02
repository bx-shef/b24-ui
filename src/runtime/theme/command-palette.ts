import { defineTheme } from '../utils/theme'
/**
 * CommandPalette
 * A searchable command palette powered by Fuse.js for fast, fuzzy text search.
 * ---
 */

export default defineTheme({
  slots: {
    root: [
      'flex flex-col',
      'min-h-0 min-w-0'
    ].join(' '),
    filter: '',
    // Air's square buttons are as tall as the field. Reserve their actual
    // width in the flex row, including when a custom button has a label.
    input: [
      'mx-1 mt-1 min-w-0 shrink-0 self-stretch rounded-(--ui-border-radius-sm) bg-(--ui-color-design-tinted-na-bg) has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-(--ui-color-design-outline-focused-stroke)',
      'has-[>[data-slot=leading]>button]:ps-0 has-[>[data-slot=trailing]>button]:pe-0',
      '[&>[data-slot=leading]:has(>button)]:static [&>[data-slot=leading]:has(>button)]:order-first [&>[data-slot=leading]:has(>button)]:ps-0',
      '[&>[data-slot=trailing]:has(>button)]:static [&>[data-slot=trailing]:has(>button)]:pe-0',
      '[&>input]:min-w-0'
    ].join(' '),
    close: '',
    back: '',
    content: 'relative overflow-hidden flex flex-col focus:outline-none',
    footer: 'p-1 border-t border-(--ui-color-divider-default)',
    viewport: [
      'relative',
      'scroll-py-1',
      'overflow-y-auto',
      'scrollbar-thin',
      'flex-1',
      'focus:outline-none'
    ].join(' '),
    group: 'p-1 isolate',
    empty: [
      'text-center',
      'text-description'
    ].join(' '),
    label: 'text-label',
    item: [
      'group',
      'relative',
      'w-full',
      'flex items-center',
      'select-none',
      'outline-none',
      'before:absolute',
      'before:z-[-1]',
      'before:inset-px',
      'before:rounded-(--ui-border-radius-sm)',
      'data-disabled:cursor-not-allowed',
      'data-disabled:opacity-[var(--b24ui-disabled-opacity,30%)]'
    ].join(' '),
    itemLeadingIcon: 'shrink-0',
    itemLeadingAvatar: 'shrink-0',
    itemLeadingAvatarSize: '',
    itemLeadingChip: 'shrink-0',
    itemLeadingChipSize: '',
    itemTrailing: 'ms-auto inline-flex items-center',
    itemTrailingIcon: 'shrink-0 text-(--ui-color-accent-main-primary)',
    itemTrailingHighlightedIcon: [
      'shrink-0',
      'text-label',
      'hidden',
      'group-data-highlighted:inline-flex'
    ].join(' '),
    itemTrailingKbds: 'hidden lg:inline-flex items-center shrink-0',
    itemTrailingKbdsSize: '',
    itemWrapper: 'flex-1 flex flex-col text-start min-w-0 overflow-hidden',
    itemLabel: 'truncate space-x-1 text-label',
    itemLabelBase: 'text-label [&>mark]:text-(--ui-color-black-base) [&>mark]:bg-(--ui-color-collab-accent-less-1)',
    itemLabelPrefix: 'text-legend',
    itemLabelSuffix: 'truncate text-description [&>mark]:text-(--ui-color-black-base) [&>mark]:bg-(--ui-color-collab-accent-less-1)',
    itemDescription: 'truncate -mt-[6px] text-description text-(length:--ui-font-size-sm) [&>mark]:text-(--ui-color-black-base) [&>mark]:bg-(--ui-color-collab-accent-less-1)'
  },
  variants: {
    virtualize: {
      true: {
        viewport: 'p-1 isolate'
      },
      false: {
        viewport: ''
      }
    },
    size: {
      xss: {
        input: 'ps-[20px] pe-[20px]', // [&>input]:h-10
        empty: 'py-3 text-(length:--ui-font-size-4xs)',
        label: 'py-1 px-[max(0px,calc(var(--ui-control-px-xss,var(--ui-control-px,1rem))_-_--spacing(1)))] text-[length:calc(var(--ui-control-text-xss,calc(10px+0.125rem))-0.125rem)]/3 gap-1',
        item: 'py-1 px-[max(0px,calc(var(--ui-control-px-xss,var(--ui-control-px,1rem))_-_--spacing(1)))] text-(length:--ui-font-size-4xs) gap-1',
        itemLeadingIcon: 'size-4',
        itemLeadingAvatarSize: '3xs',
        itemLeadingChip: 'size-4',
        itemLeadingChipSize: 'sm',
        itemTrailing: 'gap-1',
        itemTrailingIcon: 'size-4',
        itemTrailingHighlightedIcon: 'size-4',
        itemTrailingKbds: 'gap-0.5',
        itemTrailingKbdsSize: 'sm'
      },
      xs: {
        input: 'ps-[22px] pe-[22px]', // [&>input]:h-10
        empty: 'py-3 text-(length:--ui-font-size-xs)',
        label: 'py-1 px-[max(0px,calc(var(--ui-control-px-xs,var(--ui-control-px,1rem))_-_--spacing(1)))] text-[length:calc(var(--ui-control-text-xs,calc(10px+0.125rem))-0.125rem)]/3 gap-1',
        item: 'py-1 px-[max(0px,calc(var(--ui-control-px-xs,var(--ui-control-px,1rem))_-_--spacing(1)))] text-(length:--ui-font-size-xs) gap-1',
        itemLeadingIcon: 'size-4',
        itemLeadingAvatarSize: '3xs',
        itemLeadingChip: 'size-4',
        itemLeadingChipSize: 'sm',
        itemTrailing: 'gap-1',
        itemTrailingIcon: 'size-4',
        itemTrailingHighlightedIcon: 'size-4',
        itemTrailingKbds: 'gap-0.5',
        itemTrailingKbdsSize: 'sm'
      },
      sm: {
        input: 'ps-[28px] pe-[28px]', // [&>input]:h-11
        empty: 'py-4 text-(length:--ui-font-size-sm)',
        label: 'py-1.5 px-[max(0px,calc(var(--ui-control-px-sm,var(--ui-control-px,1rem))_-_--spacing(1)))] text-[length:calc(var(--ui-control-text-sm,calc(10px+0.125rem))-0.125rem)]/3 gap-1.5',
        item: 'py-1.5 px-[max(0px,calc(var(--ui-control-px-sm,var(--ui-control-px,1rem))_-_--spacing(1)))] text-(length:--ui-font-size-sm) gap-1.5',
        itemLeadingIcon: 'size-4',
        itemLeadingAvatarSize: '3xs',
        itemLeadingChip: 'size-4',
        itemLeadingChipSize: 'sm',
        itemTrailing: 'gap-1.5',
        itemTrailingIcon: 'size-4',
        itemTrailingHighlightedIcon: 'size-4',
        itemTrailingKbds: 'gap-0.5',
        itemTrailingKbdsSize: 'sm'
      },
      md: {
        input: 'ps-[40px] pe-[44px]', // [&>input]:h-12
        empty: 'py-6 text-(length:--ui-font-size-sm)',
        label: 'py-[6px] px-[max(0px,calc(var(--ui-control-px-md,var(--ui-control-px,1rem))_-_--spacing(1)))] text-[length:calc(var(--ui-control-text-md,calc(var(--ui-font-size-xs)+0.125rem))-0.125rem)] gap-[6px]',
        item: 'py-[6px] px-[max(0px,calc(var(--ui-control-px-md,var(--ui-control-px,1rem))_-_--spacing(1)))] text-(length:--ui-font-size-md) gap-[6px]',
        itemLeadingIcon: 'size-[20px]',
        itemLeadingAvatarSize: '2xs',
        itemLeadingChip: 'size-[20px]',
        itemLeadingChipSize: 'md',
        itemTrailing: 'gap-[6px]',
        itemTrailingIcon: 'size-[20px]',
        itemTrailingHighlightedIcon: 'size-[20px]',
        itemTrailingKbds: 'gap-0.5',
        itemTrailingKbdsSize: 'md'
      },
      lg: {
        input: 'ps-[40px] pe-[44px]', // [&>input]:h-13
        empty: 'py-7 text-(length:--ui-font-size-sm)',
        label: 'py-2 px-[max(0px,calc(var(--ui-control-px-lg,var(--ui-control-px,1rem))_-_--spacing(1)))] text-[length:calc(var(--ui-control-text-lg,calc(var(--ui-font-size-lg)+0.125rem))-0.125rem)] gap-2',
        item: 'py-2 px-[max(0px,calc(var(--ui-control-px-lg,var(--ui-control-px,1rem))_-_--spacing(1)))] text-(length:--ui-font-size-lg) gap-2',
        itemLeadingIcon: 'size-5',
        itemLeadingAvatarSize: '2xs',
        itemLeadingChip: 'size-5',
        itemLeadingChipSize: 'md',
        itemTrailing: 'gap-2',
        itemTrailingIcon: 'size-5',
        itemTrailingHighlightedIcon: 'size-5',
        itemTrailingKbds: 'gap-1',
        itemTrailingKbdsSize: 'md'
      },
      xl: {
        input: 'ps-[40px] pe-[44px]', // [&>input]:h-14
        empty: 'py-8 text-(length:--ui-font-size-lg)',
        label: 'py-2 px-[max(0px,calc(var(--ui-control-px-xl,var(--ui-control-px,1rem))_-_--spacing(1)))] text-[length:calc(var(--ui-control-text-xl,calc(var(--ui-font-size-2xl)+0.125rem))-0.125rem)] gap-2',
        item: 'py-2 px-[max(0px,calc(var(--ui-control-px-xl,var(--ui-control-px,1rem))_-_--spacing(1)))] text-(length:--ui-font-size-2xl) gap-2',
        itemLeadingIcon: 'size-6',
        itemLeadingAvatarSize: 'xs',
        itemLeadingChip: 'size-6',
        itemLeadingChipSize: 'lg',
        itemTrailing: 'gap-2',
        itemTrailingIcon: 'size-6',
        itemTrailingHighlightedIcon: 'size-6',
        itemTrailingKbds: 'gap-1',
        itemTrailingKbdsSize: 'lg'
      }
    },
    active: {
      true: {
        item: 'text-label not-data-disabled:before:bg-(--ui-color-design-selection-bg)',
        itemLeadingIcon: 'text-legend'
      },
      false: {
        item: [
          'text-legend',
          'data-highlighted:not-data-disabled:text-legend',
          'data-highlighted:not-data-disabled:before:bg-(--ui-color-base-7)',
          'transition-colors before:transition-colors'
        ].join(' '),
        itemLeadingIcon: [
          'text-legend',
          'group-data-highlighted:not-group-data-disabled:text-legend',
          'transition-colors'
        ].join(' ')
      }
    },
    loading: {
      true: {
        itemLeadingIcon: 'animate-spin'
      }
    }
  },
  defaultVariants: {
    size: 'md'
  }
})
