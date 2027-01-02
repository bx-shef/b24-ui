/**
 * PinInput
 * ---
 * @see Input
 */
export default () => ({
  slots: {
    root: 'relative inline-flex items-center gap-1.5',
    base: [
      'px-0 py-0',
      'border-0 focus:outline-none',
      'disabled:cursor-not-allowed',
      'disabled:pointer-events-auto',
      'disabled:select-none',
      'disabled:opacity-[var(--b24ui-disabled-opacity,30%)]',
      'disabled:resize-none',
      'text-center',
      'appearance-none transition-colors duration-300 ease-linear',
      'text-(--ui-color-base-1)',
      'style-blurred-bg-input',
      'placeholder:text-(--ui-color-design-plain-na-content-secondary)',
      'hover:text-(--ui-color-base-1)',
      'focus:text-(--ui-color-base-1)',
      'active:text-(--ui-color-base-1)',
      'font-[family-name:var(--ui-font-family-primary)] font-(--ui-font-weight-regular)',
      'focus-visible:ring-[length:var(--b24ui-focus-width,1px)]',
      'focus-visible:ring-inset',
      'focus-visible:ring-(--b24ui-border-color)'
    ].join(' '),
    separator: 'text-dimmed flex items-center justify-center'
  },
  variants: {
    size: {
      xss: {
        base: 'size-[var(--ui-control-size-xss,20px)] text-[length:var(--ui-control-text-xss,var(--ui-font-size-4xs))]/[normal]'
      },
      xs: {
        base: 'size-[var(--ui-control-size-xs,24px)] text-[length:var(--ui-control-text-xs,var(--ui-font-size-xs))]/[normal]'
      },
      sm: {
        base: 'size-[var(--ui-control-size-sm,28px)] text-[length:var(--ui-control-text-sm,var(--ui-font-size-sm))]/[normal]'
      },
      md: {
        base: 'size-[var(--ui-control-size-md,34px)] text-[length:var(--ui-control-text-md,var(--ui-font-size-lg))]/[normal]'
      },
      lg: {
        base: 'size-[var(--ui-control-size-lg,38px)] text-[length:var(--ui-control-text-lg,var(--ui-font-size-lg))]/[normal]'
      },
      xl: {
        base: 'size-[var(--ui-control-size-xl,46px)] text-[length:var(--ui-control-text-xl,var(--ui-font-size-2xl))]/[normal]'
      }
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
      true: { base: 'rounded-(--ui-border-radius-3xl)' },
      false: { base: 'rounded-(--ui-border-radius-sm)' }
    },
    noBorder: { true: { base: 'ring-0 focus-visible:ring-0 style-transparent-bg' } },
    underline: {
      true: { base: [
        'rounded-none',
        'ring-0 focus-visible:ring-0 style-transparent-bg',
        'border-b-1',
        'border-b-(--ui-color-design-outline-stroke)'
      ].join(' ') }
    },
    highlight: { true: { base: 'ring ring-inset ring-(--b24ui-border-color)' } },
    fixed: {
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
    size: 'md',
    color: 'air-primary'
  }
})
