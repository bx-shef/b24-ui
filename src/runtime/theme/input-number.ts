/**
 * InputNumber
 * Input numerical values with a customizable range.
 * ---
 * @memo not use loading
 */
import inputTheme from './input'
import { fieldGroupVariantWithRoot } from './field-group'

export default () => {
  const input = inputTheme
  // Keep the visual inset on Air buttons, but give the entire hit area to
  // either the button's pseudo-element or a native button in a custom slot.
  const stepper = [
    'absolute flex items-center',
    '[&>.ui-btn]:size-full [&>.ui-btn]:p-0 [&>.ui-btn>[data-slot=baseLine]]:px-0',
    '[&>.ui-btn]:after:absolute [&>.ui-btn]:after:-inset-x-[4px]',
    '[&>button:not(.ui-btn)]:absolute [&>button:not(.ui-btn)]:-inset-x-[4px]',
    '[&>button:not(.ui-btn)]:p-0 [&>button:not(.ui-btn)]:leading-none [&>button:not(.ui-btn)]:overflow-hidden'
  ].join(' ')

  return {
    slots: {
      root: 'isolate relative inline-flex items-center [--b24ui-step:calc(var(--b24ui-number-height)-8px)]',
      base: [
        'w-full py-0 border-0 focus:outline-none',
        'disabled:cursor-not-allowed',
        'disabled:pointer-events-auto',
        'disabled:select-none',
        'disabled:opacity-[var(--b24ui-disabled-opacity,30%)]',
        'disabled:resize-none',
        'appearance-none transition-colors duration-300 ease-linear',
        'text-(--ui-color-base-1)',
        'style-blurred-bg-input',
        'placeholder:text-(--ui-color-design-plain-na-content-secondary)',
        'hover:text-(--ui-color-base-1)',
        'focus:text-(--ui-color-base-1)',
        'active:text-(--ui-color-base-1)',
        'font-[family-name:var(--ui-font-family-primary)] font-(--ui-font-weight-regular)',
        'align-middle',
        'text-ellipsis whitespace-nowrap'
      ].join(' '),
      increment: stepper + ' end-[4px]',
      decrement: stepper,
      leading: 'absolute start-(--b24ui-number-start) inline-flex items-center pe-1.5 whitespace-nowrap',
      trailing: 'absolute end-(--b24ui-number-end) inline-flex items-center ps-1.5 whitespace-nowrap',
      tag: input.slots.tag
    },
    variants: {
      ...fieldGroupVariantWithRoot,
      size: {
        xss: { root: '[--b24ui-number-height:20px]', base: 'px-2 h-[20px] gap-1 text-(length:--ui-font-size-4xs)/[normal]' },
        xs: { root: '[--b24ui-number-height:24px]', base: 'px-2 h-[24px] gap-1 text-(length:--ui-font-size-xs)/[normal]' },
        sm: { root: '[--b24ui-number-height:28px]', base: 'px-2.5 h-[28px] gap-1.5 text-(length:--ui-font-size-sm)/[normal]' },
        md: { root: '[--b24ui-number-height:34px]', base: 'px-2.5 h-[34px] gap-1.5 text-(length:--ui-font-size-lg)/[normal]' },
        lg: { root: '[--b24ui-number-height:38px]', base: 'px-3 h-[38px] gap-2 text-(length:--ui-font-size-lg)/[normal]' },
        xl: { root: '[--b24ui-number-height:46px]', base: 'px-3 h-[46px] gap-2 text-(length:--ui-font-size-2xl)/[normal]' }
      },
      color: {
        'air-primary': { base: 'style-filled' },
        'air-primary-success': { base: 'style-filled-success' },
        'air-primary-alert': { base: 'style-filled-alert' },
        'air-primary-copilot': { base: 'style-filled-copilot' },
        'air-primary-warning': { base: 'style-filled-warning' },
        // @deprecate This rule is deprecated and will be removed in version `3.0.0` ////
        'default': { base: 'style-old-default' },
        'danger': { base: 'style-old-danger' },
        'success': { base: 'style-old-success' },
        'warning': { base: 'style-old-warning' },
        'primary': { base: 'style-old-primary' },
        'secondary': { base: 'style-old-secondary' },
        'collab': { base: 'style-old-collab' },
        'ai': { base: 'style-old-ai' }
      },
      rounded: {
        ...input.variants.rounded
      },
      noBorder: {
        ...input.variants.noBorder
      },
      underline: {
        ...input.variants.underline
      },
      disabled: {
        true: {
          increment: 'cursor-not-allowed',
          decrement: 'cursor-not-allowed'
        }
      },
      leading: {
        true: {
          root: '[--b24ui-number-start:0.5rem]',
          base: 'ps-[calc(var(--b24ui-number-start)+var(--b24ui-number-leading,0px))]!'
        }
      },
      trailing: {
        true: {
          root: '[--b24ui-number-end:0.5rem]',
          base: 'pe-[calc(var(--b24ui-number-end)+var(--b24ui-number-trailing,0px))]!'
        }
      },
      orientation: {
        horizontal: {
          base: 'text-center',
          increment: 'top-[4px] size-(--b24ui-step) [&>.ui-btn]:after:-inset-y-[4px] [&>button:not(.ui-btn)]:-inset-y-[4px] [&>.ui-btn]:[--ui-btn-height:var(--b24ui-step)] [&>.ui-btn]:[--ui-btn-icon-size:min(1.25rem,var(--b24ui-step))]',
          decrement: 'top-[4px] start-[4px] size-(--b24ui-step) [&>.ui-btn]:after:-inset-y-[4px] [&>button:not(.ui-btn)]:-inset-y-[4px] [&>.ui-btn]:[--ui-btn-height:var(--b24ui-step)] [&>.ui-btn]:[--ui-btn-icon-size:min(1.25rem,var(--b24ui-step))]'
        },
        vertical: {
          increment: 'top-[4px] [&>.ui-btn]:after:-top-[4px] [&>.ui-btn]:after:bottom-0 [&>button:not(.ui-btn)]:-top-[4px] [&>button:not(.ui-btn)]:bottom-0 [&>button:not(.ui-btn)]:text-[length:min(1rem,calc(var(--b24ui-number-height)/2))] w-(--b24ui-step) h-[calc(var(--b24ui-step)/2)] [&>.ui-btn]:[--ui-btn-height:calc(var(--b24ui-step)/2)] [&>.ui-btn]:[--ui-btn-icon-size:calc(var(--b24ui-step)/2)]',
          decrement: 'bottom-[4px] end-[4px] [&>.ui-btn]:after:-bottom-[4px] [&>.ui-btn]:after:top-0 [&>button:not(.ui-btn)]:-bottom-[4px] [&>button:not(.ui-btn)]:top-0 [&>button:not(.ui-btn)]:text-[length:min(1rem,calc(var(--b24ui-number-height)/2))] w-(--b24ui-step) h-[calc(var(--b24ui-step)/2)] [&>.ui-btn]:[--ui-btn-height:calc(var(--b24ui-step)/2)] [&>.ui-btn]:[--ui-btn-icon-size:calc(var(--b24ui-step)/2)]'
        }
      },
      highlight: {
        true: { base: '' }
      },
      fixed: {
        false: { base: '' }
      },
      increment: {
        false: { base: '' }
      },
      decrement: {
        false: { base: '' }
      }
    },
    compoundVariants: [
      // region ring for focus and highlight ////
      {
        highlight: false,
        noBorder: false,
        underline: false,
        class: {
          base: [
            'ring ring-inset',
            'ring-(--ui-color-design-outline-stroke)',
            'focus-visible:ring-[length:var(--b24ui-focus-width,1px)]',
            'focus-visible:ring-inset',
            'focus-visible:ring-(--b24ui-border-color)',
            'hover:not-disabled:not-data-disabled:ring-1 hover:not-disabled:not-data-disabled:ring-inset hover:not-disabled:not-data-disabled:ring-(--b24ui-border-color)',
            'data-[state=open]:ring-1 data-[state=open]:ring-inset data-[state=open]:ring-(--b24ui-border-color)'
          ].join(' ')
        }
      },
      {
        highlight: true,
        noBorder: false,
        underline: false,
        class: {
          base: [
            'ring ring-inset',
            'ring-(--b24ui-border-color)',
            'focus-visible:ring-[length:var(--b24ui-focus-width,1px)]',
            'focus-visible:ring-inset',
            'focus-visible:ring-(--b24ui-border-color)',
            'hover:ring-1 hover:ring-inset hover:ring-(--b24ui-border-color)',
            'data-[state=open]:ring-1 data-[state=open]:ring-inset data-[state=open]:ring-(--b24ui-border-color)'
          ].join(' ')
        }
      },
      {
        noBorder: false,
        underline: true,
        class: {
          base: [
            'focus-visible:border-(--b24ui-border-color)'
          ].join(' ')
        }
      },
      {
        highlight: true,
        noBorder: false,
        underline: true,
        class: {
          base: [
            'ring-0',
            'border-b-(--b24ui-border-color)'
          ].join(' ')
        }
      },
      {
        highlight: true,
        noBorder: true,
        underline: false,
        class: {
          base: [
            'ring-0'
          ].join(' ')
        }
      },
      // endregion ////
      // region orientation && size ////
      // region horizontal.rounded ////
      {
        orientation: 'horizontal',
        rounded: true,
        class: {
          increment: '[&>button]:rounded-3xl',
          decrement: '[&>button]:rounded-3xl'
        }
      },
      // endregion ////
      // region orientation:horizontal ////
      {
        orientation: 'horizontal',
        decrement: false,
        class: {
          base: 'text-start'
        }
      },
      // Reserve the same width for the buttons and any measured adornments.
      { decrement: true, class: { base: 'ps-(--b24ui-number-height)' } },
      { increment: true, class: { base: 'pe-(--b24ui-number-height)' } },
      { leading: true, decrement: true, class: { root: '[--b24ui-number-start:var(--b24ui-number-height)]' } },
      { trailing: true, increment: true, class: { root: '[--b24ui-number-end:var(--b24ui-number-height)]' } },
      // endregion ////
      // endregion ////
      // region fieldGroup ////
      {
        fieldGroup: ['horizontal', 'vertical'],
        size: ['xl', 'lg', 'md'],
        rounded: false,
        class: { base: 'rounded-(--ui-border-radius-md)' }
      },
      {
        fieldGroup: ['horizontal', 'vertical'],
        size: 'sm',
        rounded: false,
        class: { base: 'rounded-(--ui-border-radius-sm)' }
      },
      {
        fieldGroup: ['horizontal', 'vertical'],
        size: 'xs',
        rounded: false,
        class: { base: 'rounded-(--ui-border-radius-xs)' }
      },
      {
        fieldGroup: ['horizontal', 'vertical'],
        size: 'xss',
        rounded: false,
        class: { base: 'rounded-[5px]' }
      },
      // endregion ////
      // region fixed ////
      {
        fixed: false,
        size: 'xss',
        class: { base: 'md:text-(length:--ui-font-size-4xs)/[normal]' }
      },
      {
        fixed: false,
        size: 'xs',
        class: { base: 'md:text-(length:--ui-font-size-xs)/[normal]' }
      },
      {
        fixed: false,
        size: 'sm',
        class: { base: 'md:text-(length:--ui-font-size-sm)/[normal]' }
      },
      {
        fixed: false,
        size: 'md',
        class: { base: 'md:text-(length:--ui-font-size-lg)/[normal]' }
      },
      {
        fixed: false,
        size: 'lg',
        class: { base: 'md:text-(length:--ui-font-size-lg)/[normal]' }
      }
      // endregion ////
    ],
    defaultVariants: {
      color: 'air-primary',
      size: 'md'
    }
  }
}
