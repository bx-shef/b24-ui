import { defineTheme } from '../utils/theme'
/**
 * Textarea
 * A textarea element to input multi-line text.
 * ---
 * @memo this symlink to `src/runtime/theme/input.ts`
 * @memo not use size - this input::size=xs
 */

import { fieldGroupVariantWithRoot } from './field-group'

export default defineTheme({
  slots: {
    root: 'isolate relative inline-flex items-center',
    base: [
      'px-3',
      'w-full min-h-[calc(1lh+var(--b24ui-textarea-padding,calc(7px+2*var(--spacing))))] pt-[7px] pb-2 border-0 focus:outline-none',
      'disabled:cursor-not-allowed',
      'disabled:pointer-events-auto',
      'disabled:select-none',
      'disabled:opacity-[var(--b24ui-disabled-opacity,30%)]',
      'disabled:resize-none',
      'appearance-none transition-colors duration-300 ease-linear',
      'text-(--ui-color-base-1)',
      'style-blurred-bg-input',
      'placeholder:text-(--ui-color-base-2)',
      'hover:text-(--ui-color-base-1)',
      'focus:text-(--ui-color-base-1)',
      'active:text-(--ui-color-base-1)',
      'font-[family-name:var(--ui-font-family-primary)] font-(--ui-font-weight-regular)',
      // @memo need set lineHeight
      'text-(length:--ui-font-size-lg)/(--ui-font-line-height-2xs)',
      'align-middle'
    ].join(' '),
    leading: 'absolute top-0 start-0 flex items-center h-[calc(2*var(--b24ui-textarea-line-offset,7px)+var(--ui-font-size-lg)*var(--ui-font-line-height-2xs))] px-2',
    leadingIcon: [
      'shrink-0',
      'size-4.5',
      'text-(--b24ui-icon-color)'
    ].join(' '),
    leadingAvatar: 'shrink-0 size-[20px]',
    leadingAvatarSize: '2xs',
    trailing: 'absolute top-0 end-0 flex items-center h-[calc(2*var(--b24ui-textarea-line-offset,7px)+var(--ui-font-size-lg)*var(--ui-font-line-height-2xs))] px-[6px]',
    trailingIcon: [
      'shrink-0',
      'size-4.5',
      'text-(--b24ui-icon-color)'
    ].join(' '),
    tag: [
      'pointer-events-none select-none',
      'absolute',
      'z-10',
      '-top-[6px]',
      'right-[12px]'
    ].join(' ')
  },
  variants: {
    ...fieldGroupVariantWithRoot,
    autoresize: { true: { base: 'resize-none' } },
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
    noPadding: { true: { base: 'px-0' } },
    noBorder: { true: { base: 'ring-0 focus-visible:ring-0 style-transparent-bg' } },
    underline: {
      true: { base: [
        'rounded-none',
        'ring-0 focus-visible:ring-0 style-transparent-bg',
        'border-b-1',
        'border-b-(--ui-color-design-outline-stroke)',
        'rounded-none'
      ].join(' ') }
    },
    leading: { true: { base: '' } },
    trailing: { true: { base: '' } },
    loading: { true: { base: '' } },
    fixed: {
      false: { base: '' }
    },
    highlight: { true: { base: 'ring ring-inset ring-(--b24ui-border-color)' } }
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
          'focus-visible:border-(--b24ui-border-color)',
          'hover:not-disabled:not-data-disabled:border-(--b24ui-border-color)',
          'data-[state=open]:border-(--b24ui-border-color)'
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
    // region leading ////
    {
      leading: true,
      noPadding: false,
      class: { base: 'ps-[34px]' }
    },
    {
      leading: true,
      loading: true,
      class: { base: 'ps-[34px]' }
    },
    // endregion ////
    // region trailing ////
    {
      trailing: true,
      noPadding: false,
      class: { base: 'pe-[34px]' }
    },
    // endregion ////
    // region loading ////
    {
      loading: true,
      leading: true,
      class: {
        leadingIcon: 'size-[21px]'
      }
    },
    {
      loading: true,
      leading: false,
      trailing: true,
      class: {
        trailingIcon: 'size-[21px]'
      }
    }
    // endregion ////
  ],
  defaultVariants: {
    color: 'air-primary'
  }
})
