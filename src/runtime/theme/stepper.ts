import { defineTheme } from '../utils/theme'
/**
 * Stepper
 * A stepper component to visualize progress in a multistep workflow.
 * ---
 * @see src/runtime/theme/timeline.ts
 */

export default defineTheme({
  slots: {
    root: 'flex gap-4',
    header: 'flex',
    item: 'group text-center relative w-full',
    container: 'relative',
    trigger: [
      'cursor-pointer',
      'rounded-full',
      'font-(--ui-font-weight-medium)',
      'text-center',
      'align-middle',
      'flex items-center justify-center',
      'group-data-[state=completed]:text-(--b24ui-color) group-data-[state=active]:text-(--b24ui-color) text-description',
      'group-data-[state=completed]:bg-(--b24ui-background) group-data-[state=active]:bg-(--b24ui-background-active) focus-visible:outline-(--b24ui-background-active) bg-(--ui-color-base-8) ring ring-(--ui-color-base-7)',
      'focus-visible:outline-[length:var(--b24ui-focus-width,2px)]',
      'focus-visible:outline-offset-2'
    ].join(' '),
    indicator: 'flex items-center justify-center size-full',
    icon: 'shrink-0 max-w-full max-h-full',
    separator: [
      'absolute',
      'rounded-(--ui-border-radius-circle)',
      // @memo we not fix opacity-30 - This can be useful when you want to force navigation with controls. ////
      'group-data-[disabled]:opacity-[var(--b24ui-disabled-opacity,75%)]',
      'group-data-[state=completed]:bg-(--b24ui-background-active) bg-(--ui-color-base-6)'
    ].join(' '),
    wrapper: '',
    title: 'font-(--ui-font-weight-medium) text-legend',
    description: 'text-description text-wrap',
    content: 'size-full'
  },
  variants: {
    orientation: {
      horizontal: {
        root: 'flex-col',
        container: 'flex justify-center',
        separator: 'top-[calc(50%-2px)] h-0.5',
        wrapper: 'mt-1'
      },
      vertical: {
        header: 'flex-col gap-4',
        item: 'flex text-start',
        separator: 'start-[calc(50%-1px)] -bottom-2.5 w-0.5'
      }
    },
    size: {
      xs: {
        trigger: 'size-[var(--ui-control-size-xs,28px)] text-(length:--ui-font-size-sm)',
        icon: 'size-[26px]',
        title: 'text-(length:--ui-font-size-xs)',
        description: 'text-(length:--ui-font-size-xs)',
        wrapper: 'mt-[6px]'
      },
      sm: {
        trigger: 'size-[var(--ui-control-size-sm,32px)] text-(length:--ui-font-size-md)',
        icon: 'size-[28px]',
        title: 'text-(length:--ui-font-size-sm)',
        description: 'text-(length:--ui-font-size-sm)',
        wrapper: 'mt-2'
      },
      md: {
        trigger: 'size-[var(--ui-control-size-md,42px)] text-(length:--ui-font-size-xl)',
        icon: 'size-[38px]',
        title: 'text-(length:--ui-font-size-md)',
        description: 'text-(length:--ui-font-size-md)',
        wrapper: 'mt-[10px]'
      },
      lg: {
        trigger: 'size-[var(--ui-control-size-lg,48px)] text-(length:--ui-font-size-2xl)',
        icon: 'size-[44px]',
        title: 'text-(length:--ui-font-size-xl)',
        description: 'text-(length:--ui-font-size-xl)',
        wrapper: 'mt-[12px]'
      },
      xl: {
        trigger: 'size-[var(--ui-control-size-xl,60px)] text-(length:--ui-font-size-3xl)',
        icon: 'size-[56px]',
        title: 'text-(length:--ui-font-size-2xl)',
        description: 'text-(length:--ui-font-size-2xl)',
        wrapper: 'mt-[14px]'
      }
    },
    color: {
      'air-primary': { root: 'style-filled' },
      'air-primary-success': { root: 'style-filled-success' },
      'air-primary-alert': { root: 'style-filled-alert' },
      'air-primary-copilot': { root: 'style-filled-copilot' },
      'air-primary-warning': { root: 'style-filled-warning' }
    }
  },
  compoundVariants: [
    {
      orientation: 'horizontal',
      size: 'xs',
      class: { separator: 'start-[calc(50%+var(--ui-control-size-xs,28px)/2+2px)] end-[calc(-50%+var(--ui-control-size-xs,28px)/2+2px)]' }
    },
    {
      orientation: 'horizontal',
      size: 'sm',
      class: { separator: 'start-[calc(50%+var(--ui-control-size-sm,32px)/2+4px)] end-[calc(-50%+var(--ui-control-size-sm,32px)/2+4px)]' }
    },
    {
      orientation: 'horizontal',
      size: 'md',
      class: { separator: 'start-[calc(50%+var(--ui-control-size-md,42px)/2+7px)] end-[calc(-50%+var(--ui-control-size-md,42px)/2+7px)]' }
    },
    {
      orientation: 'horizontal',
      size: 'lg',
      class: { separator: 'start-[calc(50%+var(--ui-control-size-lg,48px)/2+8px)] end-[calc(-50%+var(--ui-control-size-lg,48px)/2+8px)]' }
    },
    {
      orientation: 'horizontal',
      size: 'xl',
      class: { separator: 'start-[calc(50%+var(--ui-control-size-xl,60px)/2+6px)] end-[calc(-50%+var(--ui-control-size-xl,60px)/2+6px)]' }
    },
    {
      orientation: 'vertical',
      size: 'xs',
      class: { separator: 'top-[calc(var(--ui-control-size-xs,28px)+2px)]', item: 'gap-1.5' }
    },
    {
      orientation: 'vertical',
      size: 'sm',
      class: { separator: 'top-[calc(var(--ui-control-size-sm,32px)+6px)]', item: 'gap-2' }
    },
    {
      orientation: 'vertical',
      size: 'md',
      class: { separator: 'top-[calc(var(--ui-control-size-md,42px)+4px)]', item: 'gap-2.5' }
    },
    {
      orientation: 'vertical',
      size: 'lg',
      class: { separator: 'top-[calc(var(--ui-control-size-lg,48px)+6px)]', item: 'gap-3' }
    },
    {
      orientation: 'vertical',
      size: 'xl',
      class: { separator: 'top-[calc(var(--ui-control-size-xl,60px)+2px)]', item: 'gap-3.5' }
    }
  ],
  defaultVariants: {
    size: 'md',
    color: 'air-primary'
  }
})
