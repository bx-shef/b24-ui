import { defineTheme } from '../utils/theme'
/**
 * Progress
 * An indicator showing the progress of a task.
 * ---
 * @link /api_d7/bitrix/ui/progressbar/common.php
 * @see /bitrix/js/ui/progressbar/
 * @see Table.loadingAnimation
 */

export default defineTheme({
  slots: {
    root: 'gap-2',
    base: [
      'relative overflow-hidden',
      'rounded-[var(--b24ui-control-radius,var(--ui-border-radius-pill))]',
      'bg-(--ui-color-base-5)'
    ].join(' '),
    indicator: [
      'rounded-[var(--b24ui-control-radius,var(--ui-border-radius-pill))]',
      'size-full',
      'transition-transform duration-200 ease-out motion-reduce:transition-none motion-reduce:data-[state=indeterminate]:animate-pulse',
      'bg-(--b24ui-background)'
    ].join(' '),
    status: [
      'flex justify-end',
      'text-legend', // text-base-500
      'duration-200 ease-out motion-reduce:transition-none'
    ].join(' '),
    steps: [
      'grid items-end',
      'text-legend'
    ].join(' '),
    step: 'truncate text-end row-start-1 col-start-1 transition-opacity ease-out'
  },
  variants: {
    animation: {
      'loading': { base: '' },
      'carousel': { base: '' },
      'carousel-inverse': { base: '' },
      'swing': { base: '' },
      'elastic': { base: '' }
    },
    color: {
      'air-primary': { root: 'style-filled' },
      'air-primary-success': { root: 'style-filled-success' },
      'air-primary-alert': { root: 'style-filled-alert' },
      'air-primary-copilot': { root: 'style-filled-copilot' },
      'air-primary-warning': { root: 'style-filled-warning' },
      'air-secondary': { root: 'style-tinted' },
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
      xs: {
        root: '[--ui-control-thickness:var(--ui-control-thickness-xs,1px)]',
        status: 'text-(length:--ui-font-size-xs)/(--ui-font-line-height-sm)',
        steps: 'text-(length:--ui-font-size-xs)/(--ui-font-line-height-sm)'
      },
      sm: {
        root: '[--ui-control-thickness:var(--ui-control-thickness-sm,2px)]',
        status: 'text-(length:--ui-font-size-sm)/(--ui-font-line-height-sm)',
        steps: 'text-(length:--ui-font-size-sm)/(--ui-font-line-height-sm)'
      },
      md: {
        root: '[--ui-control-thickness:var(--ui-control-thickness-md,4px)]',
        status: 'text-(length:--ui-font-size-sm)/(--ui-font-line-height-sm)',
        steps: 'text-(length:--ui-font-size-sm)/(--ui-font-line-height-sm)'
      },
      lg: {
        root: '[--ui-control-thickness:var(--ui-control-thickness-lg,6px)]',
        status: 'text-(length:--ui-font-size-sm)/(--ui-font-line-height-sm)',
        steps: 'text-(length:--ui-font-size-sm)/(--ui-font-line-height-sm)'
      }
    },
    step: {
      active: {
        step: 'opacity-100'
      },
      first: {
        step: 'opacity-100 text-legend'
      },
      other: {
        step: 'opacity-0'
      },
      last: {
        step: ''
      }
    },
    orientation: {
      horizontal: {
        root: 'w-full flex flex-col',
        base: 'w-full h-(--ui-control-thickness)',
        status: 'flex-row w-(--percent) transition-[width]'
      },
      vertical: {
        root: 'h-full flex flex-row-reverse',
        base: 'h-full w-(--ui-control-thickness)',
        status: 'flex-col min-w-[32px] h-(--percent) transition-[height]'
      }
    },
    inverted: {
      true: {
        status: 'self-end'
      }
    }
  },
  compoundVariants: [
    // region base ////
    {
      inverted: true,
      orientation: 'horizontal',
      class: {
        step: 'text-start',
        status: 'flex-row-reverse'
      }
    },
    {
      inverted: true,
      orientation: 'vertical',
      class: {
        steps: 'items-start',
        status: 'flex-col-reverse'
      }
    },
    // endregion ////
    // region animation ////
    {
      orientation: 'horizontal',
      animation: 'carousel',
      class: {
        indicator: 'motion-safe:data-[state=indeterminate]:animate-[carousel_2s_linear_infinite] motion-safe:data-[state=indeterminate]:rtl:animate-[carousel-rtl_2s_linear_infinite]'
      }
    },
    {
      orientation: 'vertical',
      animation: 'carousel',
      class: {
        indicator: 'motion-safe:data-[state=indeterminate]:animate-[carousel-vertical_2s_linear_infinite]'
      }
    },
    {
      orientation: 'horizontal',
      animation: 'carousel-inverse',
      class: {
        indicator: 'motion-safe:data-[state=indeterminate]:animate-[carousel-inverse_2s_linear_infinite] motion-safe:data-[state=indeterminate]:rtl:animate-[carousel-inverse-rtl_2s_linear_infinite]'
      }
    },
    {
      orientation: 'vertical',
      animation: 'carousel-inverse',
      class: {
        indicator: 'motion-safe:data-[state=indeterminate]:animate-[carousel-inverse-vertical_2s_linear_infinite]'
      }
    },
    {
      orientation: 'horizontal',
      animation: 'swing',
      class: {
        indicator: 'motion-safe:data-[state=indeterminate]:animate-[swing_2s_var(--ease-in-out)_infinite]'
      }
    },
    {
      orientation: 'vertical',
      animation: 'swing',
      class: {
        indicator: 'motion-safe:data-[state=indeterminate]:animate-[swing-vertical_2s_var(--ease-in-out)_infinite]'
      }
    },
    {
      orientation: 'horizontal',
      animation: 'elastic',
      class: {
        indicator: 'motion-safe:data-[state=indeterminate]:animate-[elastic_2s_var(--ease-in-out)_infinite]'
      }
    },
    {
      orientation: 'vertical',
      animation: 'elastic',
      class: {
        indicator: 'motion-safe:data-[state=indeterminate]:animate-[elastic-vertical_2s_var(--ease-in-out)_infinite]'
      }
    },
    {
      orientation: 'horizontal',
      animation: 'loading',
      class: {
        indicator: 'motion-safe:data-[state=indeterminate]:animate-[progressbar-loading_2s_infinite]'
      }
    },
    {
      orientation: 'vertical',
      animation: 'loading',
      class: {
        indicator: 'motion-safe:data-[state=indeterminate]:animate-[progressbar-loading-vertical_2s_infinite]'
      }
    }
    // endregion ////
  ],
  defaultVariants: {
    color: 'air-primary',
    animation: 'loading',
    size: 'md'
  }
})
