import { defineTheme } from '../utils/theme'
/**
 * Slider / Range
 * An input to select a numeric value within a range.
 * --
 */

/**
 * @FIXME error if range disabled at init mode
 */
const theme = defineTheme({
  slots: {
    root: 'relative flex items-center select-none touch-none',
    track: [
      'relative',
      'rounded-[var(--b24ui-control-radius,var(--ui-border-radius-pill))]',
      'bg-(--ui-color-base-5)',
      'grow',
      'overflow-hidden'
    ].join(' '),
    range: [
      'absolute',
      'rounded-[var(--b24ui-control-radius,var(--ui-border-radius-pill))]',
      'bg-(--b24ui-background)'
    ].join(' '),
    thumb: [
      'rounded-[var(--b24ui-control-radius,var(--ui-border-radius-pill))]',
      'bg-(--ui-color-base-white-fixed)',
      'shadow-md ring-1 ring-(--ui-color-base-3)',
      'outline-transparent focus-visible:outline-[length:var(--b24ui-focus-width,2px)] focus-visible:outline-offset-2',
      'not-data-disabled:hover:ring-2 not-data-disabled:hover:ring-(--b24ui-background-hover)',
      'focus-visible:outline-(--b24ui-background-hover)'
    ].join(' ')
  },
  variants: {
    color: {
      'air-primary': { root: 'style-filled' },
      'air-primary-success': { root: 'style-filled-success' },
      'air-primary-alert': { root: 'style-filled-alert' },
      'air-primary-copilot': { root: 'style-filled-copilot' },
      'air-primary-warning': { root: 'style-filled-warning' },
      // @deprecate ////
      'default': { root: 'style-old-default' },
      'danger': { root: 'style-old-danger' },
      'success': { root: 'style-old-success' },
      'warning': { root: 'style-old-warning' },
      'primary': { root: 'style-old-primary' },
      'secondary': { root: 'style-old-secondary' },
      'collab': { root: 'style-old-collab' },
      'ai': { root: 'style-old-ai' }
    },
    size: {
      xs: { root: '[--ui-control-thickness:var(--ui-control-thickness-xs,1px)] [--ui-control-box:var(--ui-control-box-xs,12px)]', thumb: 'size-[var(--ui-control-box-xs,12px)]' },
      sm: { root: '[--ui-control-thickness:var(--ui-control-thickness-sm,2px)] [--ui-control-box:var(--ui-control-box-sm,14px)]', thumb: 'size-[var(--ui-control-box-sm,14px)]' },
      md: { root: '[--ui-control-thickness:var(--ui-control-thickness-md,4px)] [--ui-control-box:var(--ui-control-box-md,16px)]', thumb: 'size-[var(--ui-control-box-md,16px)]' },
      lg: { root: '[--ui-control-thickness:var(--ui-control-thickness-lg,6px)] [--ui-control-box:var(--ui-control-box-lg,20px)]', thumb: 'size-[var(--ui-control-box-lg,20px)]' }
    },
    orientation: {
      horizontal: {
        root: 'w-full min-h-(--ui-control-box)',
        track: 'h-(--ui-control-thickness)',
        range: 'h-full'
      },
      vertical: {
        root: 'flex-col h-full min-w-(--ui-control-box)',
        track: 'w-(--ui-control-thickness)',
        range: 'w-full'
      }
    },
    disabled: {
      true: { root: 'opacity-[var(--b24ui-disabled-opacity,30%)] cursor-not-allowed' }
    }
  },
  defaultVariants: {
    color: 'air-primary',
    size: 'md'
  }
})

// Retain rules for sizes supplied by app.config without advertising them
// as built-in Air sizes or changing the default scale.
export default {
  ...theme,
  compoundVariants: [
    { orientation: 'horizontal', size: 'xl', class: { track: 'h-[10px]' } },
    { orientation: 'vertical', size: 'xl', class: { track: 'w-[10px]' } }
  ]
}
